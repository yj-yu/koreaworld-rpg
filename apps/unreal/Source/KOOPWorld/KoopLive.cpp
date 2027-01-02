#include "KoopGameMode.h"
#include "KoopFrame.h"
#include "KoopBlocks.h"
#include "KoopScenery.h"
#include "KoopEdges.h"
#include "KoopRelief.h"
#include "KoopSurfaces.h"
#include "KoopMeshLifetime.h"
#include "KoopDress.h"
#include "KoopCrowdLayer.h"
#include "KoopPasserLayer.h"
#include "KoopPosePrefetchLayer.h"
#include "KoopWeatherLayer.h"
#include "KoopMeadowLayer.h"
#include "KoopSeaLayer.h"
#include "KoopSeaLightLayer.h"
#include "KoopWalkLayer.h"
#include "KoopWindFarmLayer.h"
#include "KoopTurfLayer.h"
#include "KoopCanopyLayer.h"
#include "KoopTransportLayer.h"
#include "KoopActivityLayer.h"
#include "KoopSceneLayer.h"
#include "KoopSurvey.h"
#include "KoopDistrictView.h"
#include "KoopLandmark.h"
#include "Engine/AssetManager.h"
#include "Engine/StreamableManager.h"
#include "KoopTrees.h"
#include "KoopRoad.h"
#include "KoopStreetLight.h"
#include "KoopEntryLight.h"
#include "KoopSiteLamps.h"
#include "KoopShopLightLayer.h"
#include "KoopSignLayer.h"
#include "KoopSkyLayer.h"
#include "KoopForest.h"

#include "Async/Async.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/HierarchicalInstancedStaticMeshComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/SpotLightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Camera/PlayerCameraManager.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/Pawn.h"
#include "HAL/FileManager.h"
#include "HAL/IConsoleManager.h"
#include "InputCoreTypes.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/PackageName.h"
#include "UObject/StrongObjectPtr.h"
#include "Misc/Paths.h"
#include "ProfilingDebugging/CsvProfiler.h"
#include "ProceduralMeshComponent.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "UnrealClient.h"
#include "Widgets/SWindow.h"

// Use the engine CSV capture to separate CPU-side streaming, frame processing
// and animation from render thread, shader compilation and GPU stalls.
CSV_DEFINE_CATEGORY(KoopWorld,true);

// A developer second view. The normal game, editor bake and packaged build
// never start a process or listen on a port. The link is disabled in Shipping.
namespace KoopLiveInternal
{
using FJsonLink = TSharedPtr<FJsonObject>;
#if WITH_EDITOR
static TAutoConsoleVariable<int32> TileCompileFrames(
    TEXT("r.KOOP.TileCompileFrames"),1,
    TEXT("Defer pending editor mesh builds for up to 0, 1 or 2 stream updates before normal tile staging."));
#endif
static TAutoConsoleVariable<int32> RegionalArt(
    TEXT("r.KOOP.RegionalArt"),1,
    TEXT("Enable original regional artwork on newly streamed near tiles."));
static TAutoConsoleVariable<int32> VehicleTint(
    TEXT("r.KOOP.VehicleTint"),1,TEXT("Apply the traffic instance colours from the game."));
static TAutoConsoleVariable<int32> NearMeadow(
    TEXT("r.KOOP.Meadow"),1,TEXT("Stream the camera grass patch. 0 keeps the tile fallback."));
static TAutoConsoleVariable<int32> TurfDetail(
    TEXT("r.KOOP.Turf"),1,TEXT("Use the local terrain and permitted land cover for grass between 5 and 50 metres."));
static TAutoConsoleVariable<float> SkyOcclusion(
    TEXT("r.KOOP.SkyOcclusion"),.55f,TEXT("Ambient occlusion from local buildings and high decks on streets and terrain. 0 disables it."));
static TAutoConsoleVariable<int32> CoastalDetail(
    TEXT("r.KOOP.CoastalDetail"),1,TEXT("Use the original near field for sea colour and surf."));
static TAutoConsoleVariable<int32> SeaBeacons(
    TEXT("r.KOOP.Beacons"),1,TEXT("Show rotating lighthouse beacons at dusk and night."));
static TAutoConsoleVariable<int32> WindFarms(
    TEXT("r.KOOP.WindFarms"),1,TEXT("Show the wind turbines from the same game weather and farm locations."));
static TAutoConsoleVariable<int32> WalkSight(
    TEXT("r.KOOP.WalkSight"),1,TEXT("Retract the third person walking camera behind solid scenery. 2 logs changes."));
static TAutoConsoleVariable<int32> RailSightMode(
    TEXT("r.KOOP.RailSight"),1,TEXT("Protect the followed actor from foreground rail barriers. 0 disables, 2 logs changes."));
static TAutoConsoleVariable<int32> RailCameraMode(
    TEXT("r.KOOP.RailCamera"),1,TEXT("Retract the vehicle camera ahead of rail screens. 0 uses the mask alone, 2 logs changes."));
static TAutoConsoleVariable<int32> TransferGeometry(
    TEXT("r.KOOP.TransferGeometry"),1,TEXT("Transfer off-thread geometry to unregistered components without copying arrays."));
static TAutoConsoleVariable<int32> GroundCover(
    TEXT("r.KOOP.GroundCover"),1,TEXT("Use original woodland and agricultural land classes for ground shading."));

UMaterialInterface* OptionalFinish(const TCHAR* Kind)
{
    const FString Name=FString::Printf(TEXT("M_V4_%s_Both"),Kind)+KoopSurfaces::Suffix();
    const FString Package=TEXT("/Game/KOOP/Generated/V4/")+Name;
    if (!FPackageName::DoesPackageExist(Package)) return nullptr;
    return LoadObject<UMaterialInterface>(nullptr,*(Package+TEXT(".")+Name),nullptr,LOAD_NoWarn);
}
static TAutoConsoleVariable<int32> GeometryGroups(
    TEXT("r.KOOP.GeometryGroups"),1,
    TEXT("Bound procedural sections by source neighbourhood. 0 uses one bound per tile. "
         "2 also skips shadows from water and outer survey meshes."));
static TAutoConsoleVariable<int32> SplitWideShadows(
    TEXT("r.KOOP.SplitWideShadows"),0,
    TEXT("Isolate street sections over 750 m in grouped tiles. 0 off, 1 models, 2 all regular surfaces. "
         "Applies on the next tile load. Keeps the existing shadow and visibility rules."));
static TAutoConsoleVariable<float> StageBudget(
    TEXT("r.KOOP.StageBudget"),0.f,
    TEXT("Soft milliseconds for hidden registration of replacement street meshes. "
         "0 uses direct registration. Yields between components for at most four updates."));
static TAutoConsoleVariable<int32> LocalBounds(
    TEXT("r.KOOP.LocalBounds"),0,
    TEXT("Spatial bins for dense street surfaces on new tiles. 0 original, 1 250 m, 2 125 m."));
static TAutoConsoleVariable<int32> ReliefMode(
    TEXT("r.KOOP.ReliefTransition"),1,
    TEXT("Distant bare terrain transitions. 0 disables them, 2 logs each frame and rejection."));
static TAutoConsoleVariable<float> SignDistance(
    TEXT("r.KOOP.SignDistance"),210.f,
    TEXT("Shop lettering radius in metres. 0 disables the optional sidecar."));
static TAutoConsoleVariable<int32> ForestDistance(
    TEXT("r.KOOP.TreeDistance"),0,
    TEXT("Maximum draw distance in metres at tile load. 0 keeps the authored tree ranges."));
static TAutoConsoleVariable<int32> ForestShadow(
    TEXT("r.KOOP.TreeShadows"),1,
    TEXT("Cast local tree shadows on new street tiles."));
static TAutoConsoleVariable<int32> ForestLod(
    TEXT("r.KOOP.TreeLod"),1,
    TEXT("Select tree models by projected height. 0 keeps one model at every distance."));
static TAutoConsoleVariable<int32> ForestWind(
    TEXT("r.KOOP.TreeWind"),1,
    TEXT("Wind on nearby street trees. 0 holds the trees still, 1 uses the local KWF wind."));
static TAutoConsoleVariable<float> StreetDistance(
    TEXT("r.KOOP.StreetLightDistance"),120.f,
    TEXT("Street lighting radius in metres. 0 keeps the lenses only."));
static TAutoConsoleVariable<int32> ShopLightCount(
    TEXT("r.KOOP.ShopLights"),KoopShop::Limit,
    TEXT("Maximum nearby shop window lights, 0 to 8. 0 keeps illuminated panes only."));
static TAutoConsoleVariable<float> ShopLightStrength(
    TEXT("r.KOOP.ShopCandelas"),14.f,
    TEXT("Shop window spill in candelas at full output. Does not alter pane emission."));
static TAutoConsoleVariable<int32> SiteLightMode(
    TEXT("r.KOOP.SiteLights"),1,
    TEXT("Add park and courtyard pools to the street light budget. 0 keeps their lenses only."));
static TAutoConsoleVariable<float> CarDistance(
    TEXT("r.KOOP.VehicleLightDistance"),52.f,
    TEXT("Traffic lighting radius in metres. Driver lights stay active."));
struct FVehicleLenses
{
    FVector Head;
    FVector Tail;
    float Power;
};
struct FStreetHead
{
    FVector Centre;
    KoopStreet::Fitting Type;
    float Gain = 1.f;
    float Spread = 1.f;
    float Yaw = 0.f;
};
struct FLocalLamp
{
    TWeakObjectPtr<UMaterialInstanceDynamic> Material;
    FVector Emitter=FVector::ZeroVector;
    // The fixture lens is smaller than a pixel in the distance. Feed the
    // existing HDR bloom through the actual aperture, with no extra geometry.
    // Panels, signs and custom materials keep their authored night response.
    void Apply(float Night) const
    {
        if (auto* Mat=Material.Get())
        {
            if (Emitter.IsZero()) Mat->SetScalarParameterValue(TEXT("Night"),Night);
            else
            {
                Mat->SetScalarParameterValue(TEXT("LensR"),Emitter.X*Night);
                Mat->SetScalarParameterValue(TEXT("LensG"),Emitter.Y*Night);
                Mat->SetScalarParameterValue(TEXT("LensB"),Emitter.Z*Night);
            }
        }
    }
};
struct FPartMotion
{
    FVector Pivot = FVector::ZeroVector;
    bool bSpin = false;
    bool bSteer = false;
    bool bTail = false;
    bool bTrafficLens = false;
    bool bTrafficTint = false;
    bool bPasser = false;
    bool bShoulder = false;
    bool bHip = false;
    bool bJet = false;
    TWeakObjectPtr<UMaterialInstanceDynamic> Light,ServiceLight;
    KoopLive::Position Lens{};
    FTransform Local(float Steer, float Spin) const
    {
        const auto R = KoopLive::Wheel(bSteer ? Steer : 0.,bSpin ? Spin : 0.);
        const FQuat Q(R.X,R.Y,R.Z,R.W);
        return FTransform(Q,Pivot-Q.RotateVector(Pivot));
    }
    FTransform Flight(const KoopLayers::Frame& Layers) const
    {
        const auto& F = Layers.Base.State;
        if (!bJet)
        {
            // Without the pose the limbs keep the baked rest pose.
            if (!Layers.HasPose) return FTransform::Identity;
            const float* R = Layers.Posed.Limb(bHip,Pivot.Y);
            const FQuat Q(R[0],R[1],R[2],R[3]);
            return FTransform(Q,Pivot-Q.RotateVector(Pivot));
        }
        const auto Jet = KoopLive::Jet(F.Thrust,double(F.Simulation)/60.,Pivot.Y);
        const FVector Scale(Jet.Width,Jet.Width,Jet.Length);
        return FTransform(FQuat::Identity,Pivot-Pivot*Scale,Scale);
    }
};
using FTileData = TPair<KoopLive::Surface, FProcMeshSection>;

FVector LivePoint(const KoopLive::Position& P) { return FVector(P.X, P.Y, P.Z); }
FVector FrameOffset(FIntPoint Key, FIntPoint Centre)
{
    return FVector((double(Centre.Y)-Key.Y)*100000., (double(Key.X)-Centre.X)*100000., 0);
}
const TCHAR* RegionFolder(int32 Level)
{
    return Level==KoopScenery::Streets ? TEXT("Regions") :
        Level==KoopScenery::District ? TEXT("District") : TEXT("Vista");
}
using FGround = TSharedPtr<KoopEdges::Grid,ESPMode::ThreadSafe>;
void BuildVertex(FProcMeshSection& Section,int32 I,const KoopGeometry::Vertex& Source)
{
    FProcMeshVertex& V = Section.ProcVertexBuffer[I];
    V.Position = FVector(Source.P[0], Source.P[1], Source.P[2]);
    V.Normal = FVector(Source.N[0], Source.N[1], Source.N[2]).GetSafeNormal();
    if (V.Normal.IsNearlyZero()) V.Normal = FVector::UpVector;
    FVector Tangent, Bitangent;
    V.Normal.FindBestAxisVectors(Tangent, Bitangent);
    V.Tangent = FProcMeshTangent(Tangent, false);
    V.UV0 = FVector2D(Source.UV[0], Source.UV[1]);
    V.UV1 = FVector2D(Source.Tags[0], Source.Tags[1]);
    V.Color = FLinearColor(Source.Colour[0],Source.Colour[1],Source.Colour[2],Source.Colour[3]).ToFColor(false);
    Section.SectionLocalBox += V.Position;
}
// rail-viaduct.js uses negative aR.y for the concrete web, parapet
// and acoustic screens. Rail heads, ballast, platform roofs and station
// halls have other ranges. Test the original high and low UV pair.
static bool RailBarrier(const FProcMeshVertex& V)
{
    const double Y=V.UV0.Y+V.UV2.Y;
    return V.UV1.X==59. && Y>=-16. && Y<=-5.2;
}

// Split only the protected triangles on the region worker, after any
// spatial partition. One small masked section per tile avoids re-creating
// a large procedural render proxy whenever the third person lens moves.
// A wholly eligible section can keep its existing draw and vertex buffer.
static bool SplitRailBarriers(FProcMeshSection& Part,FProcMeshSection& Barriers)
{
    auto& Vertices=Part.ProcVertexBuffer;
    auto& Indices=Part.ProcIndexBuffer;
    if (!Vertices.ContainsByPredicate(RailBarrier)) return false;
    const auto Accept=[&](int32 At)
    {
        return RailBarrier(Vertices[Indices[At]]) && RailBarrier(Vertices[Indices[At+1]]) &&
            RailBarrier(Vertices[Indices[At+2]]);
    };
    int32 First=0;
    while (First<Indices.Num() && Accept(First)) First+=3;
    if (First==Indices.Num()) return true;
    int32 Write=0;
    TArray<int32> Map;
    Map.Init(INDEX_NONE,Vertices.Num());
    for (int32 At=0;At<Indices.Num();At+=3)
    {
        const bool bSplit=Accept(At);
        for (int32 I=At;I<At+3;++I)
        {
            const uint32 Source=Indices[I];
            if (!bSplit) { Indices[Write++]=Source;continue; }
            int32& Next=Map[Source];
            if (Next==INDEX_NONE)
            {
                Next=Barriers.ProcVertexBuffer.Add(Vertices[Source]);
                Barriers.SectionLocalBox+=Vertices[Source].Position;
            }
            Barriers.ProcIndexBuffer.Add(uint32(Next));
        }
    }
    if (Write==Indices.Num()) return false;
    Indices.SetNum(Write,EAllowShrinking::No);
    // Retain shared corners in both sections, with no orphaned positions
    // in GPU buffers or overly broad bounds on the remaining station.
    for (uint32 Id:Indices) Map[Id]=INDEX_NONE;
    Part.SectionLocalBox.Init();
    int32 Keep=0;
    for (int32 I=0;I<Vertices.Num();++I)
    {
        if (Map[I]!=INDEX_NONE) continue;
        Map[I]=Keep;
        Part.SectionLocalBox+=Vertices[I].Position;
        if (Keep!=I) Vertices[Keep]=Vertices[I];
        ++Keep;
    }
    Vertices.SetNum(Keep,EAllowShrinking::No);
    for (uint32& Id:Indices) Id=uint32(Map[Id]);
    return false;
}
constexpr const TCHAR* TreeIDs[]={TEXT("models/tree-pine"),TEXT("models/tree-zelkova"),TEXT("models/tree-ginkgo")};
static_assert(UE_ARRAY_COUNT(TreeIDs)==KoopTrees::Groups::Kinds);
struct FSiteInstances
{
    FString Asset;
    KoopLandmark::Schedule Clock;
    TArray<FTransform> Transforms;
    TArray<float> FixtureTints;
    bool bTree=false;
};
struct FPendingRegion
{
    KoopCanopy::FData Shelter;
    FGround Ground;
    TUniquePtr<KoopShop::Fronts> ShopFronts;
    KoopSea::FProfile Sea;
    KoopSeaLights::FCatalog SeaLights;
    KoopWindFarms::FCatalog WindFarms;
    KoopTurf::FField Turf;
    TUniquePtr<KoopRelief::Heights> ReliefSource;
    double ReliefRead=0.;
    FString Signs;
    FString Canopy;
    int32 Level = KoopScenery::Streets;
    FIntPoint Key;
    TArray<FTileData> Data;
    TMap<int32,FIntVector> Blocks;
    TMap<int32,KoopWalkSight::FSection> Sight;
    TMap<int32,KoopWalkSight::FSection> RailSight;
    TArray<FStreetHead> Streets;
    TArray<FSiteInstances> Props;
    double ReadSeconds=0.;
};
using FIncoming = TSharedPtr<FPendingRegion, ESPMode::ThreadSafe>;

void ReadProps(FPendingRegion& Destination,const FJsonLink& Layout);

FJsonLink ReadLayout(const FString& File)
{
    FString Text;
    FJsonLink Doc;
    const FJsonLink* Layout=nullptr;
    if (!FPaths::FileExists(File) || !FFileHelper::LoadFileToString(Text,*File) ||
        !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text),Doc) || !Doc ||
        !Doc->TryGetObjectField(TEXT("layout"),Layout) || !Layout) return {};
    return *Layout;
}

KoopTrees::Groups ForestGroups(const FJsonLink& Layout,uint32 Total)
{
    const TArray<TSharedPtr<FJsonValue>>* Counts=nullptr;
    double Values[KoopTrees::Groups::Kinds];
    if (!Layout || !Layout->TryGetArrayField(TEXT("treeCounts"),Counts) || !Counts ||
        Counts->Num()!=static_cast<int32>(UE_ARRAY_COUNT(Values)))
        return KoopTrees::Groups::Read(Total);
    for (int32 I=0;I<Counts->Num();++I)
    {
        const auto& V=(*Counts)[I];
        if (!V.IsValid() || V->Type!=EJson::Number || !V->TryGetNumber(Values[I]))
            return KoopTrees::Groups::Read(Total);
    }
    return KoopTrees::Groups::Read(Total,Values,UE_ARRAY_COUNT(Values));
}

// Only POD geometry here. Create and register UObjects on the game thread.
FIncoming ReadRegion(const FString& Base, FIntPoint Key,int32 Layer=0,bool bClose=false,bool bShelter=false)
{
    const double Started=FPlatformTime::Seconds();
    TArray<uint8> Data;
    KoopLive::Tile Record;
    if (!FFileHelper::LoadFileToArray(Data, *(Base + TEXT(".kwr"))) ||
        !Record.Open(Data.GetData(), Data.Num(), Key.X, Key.Y)) return {};
    FIncoming Result = MakeShared<FPendingRegion, ESPMode::ThreadSafe>();
    Result->Key = Key;
    const auto Layout=ReadLayout(Base + TEXT(".json"));
    TArray<uint8> SeaPixels;
    KoopSea::Field Sea;
    if (Layout)
    {
        Result->Sea.Read(Layout,Sea,SeaPixels);
        if (!KoopSeaLights::Read(*Layout,Key,Result->SeaLights))
            UE_LOG(LogTemp,Warning,TEXT("KOOP_TILE ignored malformed seaLights %d_%d"),Key.X,Key.Y);
        if (!KoopWindFarms::Read(*Layout,Key,Result->WindFarms))
            UE_LOG(LogTemp,Warning,TEXT("KOOP_TILE ignored malformed windFarms %d_%d"),Key.X,Key.Y);
        if (!KoopTurf::Read(*Layout,Result->Turf))
            UE_LOG(LogTemp,Warning,TEXT("KOOP_TILE ignored malformed turf %d_%d"),Key.X,Key.Y);
        ReadProps(*Result,Layout);
        FString Season;
        if (Layout->TryGetStringField(TEXT("canopy"),Season) &&
            (Season==TEXT("spring") || Season==TEXT("summer") || Season==TEXT("bare") ||
             Season==TEXT("autumn1") || Season==TEXT("autumn2") || Season==TEXT("autumn3")))
            Result->Canopy=TEXT("-")+Season;
    }
    if (Layer==KoopScenery::District)
    {
        const FString File=Base+TEXT(".ktf");
        const int64 Size=IFileManager::Get().FileSize(*File);
        TArray<uint8> Bytes;
        KoopTrees::View Forest;
        if (Size>=16 && Size<=KoopTrees::View::Budget && FFileHelper::LoadFileToArray(Bytes,*File) &&
            Forest.Open(Bytes.GetData(),Bytes.Num(),Key.X,Key.Y))
        {
            const auto Groups=ForestGroups(Layout,Forest.Count);
            uint32 Start=0;
            for (uint32 Kind=0;Kind<KoopTrees::Groups::Kinds;++Kind)
            {
                if (!Groups.Counts[Kind]) continue;
                auto& Set=Result->Props.AddDefaulted_GetRef();
                Set.Asset=TreeIDs[Kind];
                Set.bTree=true;
                auto& Rows=Set.Transforms;
                Rows.Reserve(Groups.Counts[Kind]);
                for (uint32 I=0;I<Groups.Counts[Kind];++I)
                {
                    const auto Tree=Forest.At(Start++);
                    Rows.Emplace(FRotator(0,Tree.Yaw,0),FVector(Tree.Root.X,Tree.Root.Y,Tree.Root.Z),
                        FVector(Tree.Scale));
                }
            }
        }
    }
    if (bClose && bShelter)
        Result->Shelter=MakeShared<KoopCanopy::Field,ESPMode::ThreadSafe>();
    KoopStreet::SiteLamps SiteLamps;
    FProcMeshSection Barriers;
    const int32 Divide=bClose && GeometryGroups.GetValueOnAnyThread()>0 ?
        FMath::Clamp(LocalBounds.GetValueOnAnyThread(),0,2) : 0;
    Record.Each([&](KoopLive::Surface Type, const KoopGeometry::View& Mesh)
    {
        if (!Layer || Layer==KoopScenery::Streets) SiteLamps.Read(Type,Mesh);
        if (Result->Shelter) Result->Shelter->Read(Type,Mesh);
        if (Type==KoopLive::Surface::Terrain && Result->Turf && !Result->Turf->Ready)
            Result->Turf->Ground(Mesh);
        if (Type==KoopLive::Surface::Shop && (!Layer || Layer==KoopScenery::Streets))
        {
            if (!Result->ShopFronts) Result->ShopFronts=MakeUnique<KoopShop::Fronts>();
            Result->ShopFronts->Read(Mesh);
        }
        if (Layer && Result->Data.IsEmpty() && Type==KoopLive::Surface::Terrain)
        {
            auto Grid=MakeShared<KoopEdges::Grid,ESPMode::ThreadSafe>();
            if (Grid->Read(Mesh,Layer!=KoopScenery::Vista)) Result->Ground=Grid;
            // Roads, water and buildings must never be detached from their
            // own ground. A bare district can bring trees in at completion.
            if (Layer==KoopScenery::District && Record.Header.Count==1 && Result->Ground &&
                ReliefMode.GetValueOnAnyThread()>0 &&
                !Result->Props.ContainsByPredicate([](const FSiteInstances& Set){ return !Set.bTree; }))
            {
                const double Start=FPlatformTime::Seconds();
                auto Heights=MakeUnique<KoopRelief::Heights>();
                if (Heights->Read(Mesh) && !Heights->Wet) Result->ReliefSource=MoveTemp(Heights);
                Result->ReliefRead=FPlatformTime::Seconds()-Start;
            }
        }
        auto& Pair = Result->Data.Emplace_GetRef(Type, FProcMeshSection{});
        FProcMeshSection& Section = Pair.Value;
        Section.bEnableCollision = false;
        Section.bSectionVisible = true;
        Section.ProcVertexBuffer.SetNum(Mesh.Vertices);
        Section.ProcIndexBuffer.SetNumUninitialized(Mesh.Indices);
        for (uint32 I = 0; I < Mesh.Vertices; ++I)
        {
            const auto Source=Mesh.At(I);
            BuildVertex(Section,I,Source);
            if (Type==KoopLive::Surface::Model &&
                (Source.Tags[0]==59.f || Source.Tags[0]==60.f || Source.Tags[0]==63.f))
            {
                // A rail coordinate follows the entire source way across
                // tile edges. Split before the procedural mesh's half-UV
                // conversion so kilometre values keep millimetre detail.
                auto& V=Section.ProcVertexBuffer[I];
                const FVector2D High(8.*FMath::RoundToDouble(V.UV0.X/8.),
                                    8.*FMath::RoundToDouble(V.UV0.Y/8.));
                V.UV2=V.UV0-High;
                V.UV0=High;
            }
            if (Type==KoopLive::Surface::Terrain && Sea.Data)
            {
                // Regional terrain is sampled on the same 10 m lattice.
                // Ignore distant context outside the source near field.
                const auto Wave=Sea.At(Source.P[0],Source.P[1]);
                FProcMeshVertex& V=Section.ProcVertexBuffer[I];
                V.UV2=FVector2D(Wave.Metres,Wave.Surge);
                V.UV3=FVector2D(Wave.Sand,Wave.Coast);
            }
            if (Type==KoopLive::Surface::Road)
            {
                FProcMeshVertex& V=Section.ProcVertexBuffer[I];
                const KoopRoad::Survey Lane(Source);
                if (KoopRoad::IsWaterWalk(Source.Tags[0])) V.UV0.Y=KoopRoad::WalkHigh(Source.UV[1]);
                V.Color = FLinearColor(Lane.R,Lane.G,Lane.B,1.f).ToFColor(false);
                V.UV2 = FVector2D(Lane.LineX,Lane.LineY);
                V.UV3 = FVector2D(Lane.MarkX,Lane.MarkY);
            }
        }
        for (uint32 I = 0; I < Mesh.Indices; ++I) Section.ProcIndexBuffer[I] = Mesh.Index(I);
        const int32 First=Result->Data.Num()-1;
        if (Divide && First>0 && KoopBlocks::Eligible(Type,Mesh))
        {
            auto Grid=KoopBlocks::Partition(Mesh,Divide==1?250:125);
            if (!Grid.empty())
            {
                // The full worker section already contains the exact lane
                // survey and rail UV residuals. Copy those values directly.
                const FTileData Original=Result->Data.Pop(EAllowShrinking::No);
                for (const auto& Cell:Grid)
                {
                    const int32 Next=Result->Data.Num();
                    Result->Blocks.Add(Next,FIntVector(Cell.North,Cell.East,8));
                    auto& Out=Result->Data.Emplace_GetRef(Type,FProcMeshSection{}).Value;
                    Out.bEnableCollision=false;
                    Out.bSectionVisible=true;
                    Out.ProcVertexBuffer.Reserve(int32(Cell.Source.size()));
                    for (uint32 J:Cell.Source)
                    {
                        const auto& Corner=Original.Value.ProcVertexBuffer[J];
                        Out.ProcVertexBuffer.Add(Corner);
                        Out.SectionLocalBox+=Corner.Position;
                    }
                    Out.ProcIndexBuffer.Append(Cell.Indices.data(),int32(Cell.Indices.size()));
                }
            }
        }
        // Build each camera query against its final component and section.
        for (int32 Index=First;Index<Result->Data.Num();++Index)
        {
            auto& Piece=Result->Data[Index].Value;
            if (bClose && !Piece.ProcVertexBuffer.IsEmpty() &&
                (Type==KoopLive::Surface::Model || Type==KoopLive::Surface::Wall ||
                 Type==KoopLive::Surface::Shop || Type==KoopLive::Surface::Glass))
            {
                // Grass, masked foliage, chain link, wires and painted streets
                // never displace the lens. A platform canopy or a wall can.
                const double Code=Type==KoopLive::Surface::Model ? Piece.ProcVertexBuffer[0].UV1.X : 0.;
                if (Code==60. || (Code==59. && SplitRailBarriers(Piece,Barriers)))
                    Result->RailSight.Add(Index).Build(Piece);
                else if (Code!=35. && Code!=39. && Code!=41. && Code!=61. && Code!=63.)
                    Result->Sight.Add(Index).Build(Piece);
            }
        }
    });
    if (!Barriers.ProcIndexBuffer.IsEmpty())
    {
        const int32 Index=Result->Data.Emplace(KoopLive::Surface::Model,MoveTemp(Barriers));
        Result->RailSight.Add(Index).Build(Result->Data[Index].Value);
    }
    if (!Layer || Layer==KoopScenery::Streets) SiteLamps.Finish([&](const KoopStreet::Emitter& H)
    {
        Result->Streets.Add(FStreetHead{FVector(H.North,H.East,H.Up),H.Type,H.Gain,H.Spread});
    });
    if (Result->Shelter)
    {
        Result->Shelter->Finish();
        if (!Result->Shelter->Ready()) Result->Shelter.Reset();
    }
    Result->ReadSeconds=FPlatformTime::Seconds()-Started;
    return Result;
}

using FSceneryBatch = TArray<FIncoming>;
struct FCandidate
{
    FIntPoint Key;
    int32 Level;
    int64 Score;
};

FSceneryBatch FindRegions(const FString& Root,FIntPoint Centre,KoopScenery::Range Range,
                          const TMap<FIntPoint,int32>& Resident,bool bShelter)
{
    // Snapshot only. File discovery, validation and vertex conversion
    // happen off the game thread. No UObject access on this path.
    TArray<FCandidate> Requests;
    TSet<FIntPoint> Picked;
    for (int32 Level=KoopScenery::Streets; Level>=KoopScenery::Vista; --Level)
    {
        if (!Range.Wants(Centre.X,Centre.Y,Centre.X,Centre.Y,Level)) continue;
        TArray<FString> Files;
        IFileManager::Get().FindFiles(Files,*FPaths::Combine(Root,RegionFolder(Level),TEXT("*.kwr")),true,false);
        for (const auto& File : Files)
        {
            FString East,South;
            FIntPoint Key;
            if (!FPaths::GetBaseFilename(File).Split(TEXT("_"),&East,&South) ||
                !LexTryParseString(Key.X,*East) || !LexTryParseString(Key.Y,*South) ||
                Picked.Contains(Key) ||
                !Range.Offer(Centre.X,Centre.Y,Key.X,Key.Y,Level,Resident.FindRef(Key))) continue;
            Picked.Add(Key);
            Requests.Add(FCandidate{Key,Level,KoopScenery::Range::Rank(Centre.X,Centre.Y,Key.X,Key.Y,Level)});
        }
    }
    Requests.Sort([](const FCandidate& A,const FCandidate& B){ return A.Score<B.Score; });
    FSceneryBatch Result;
    int64 Decoded=0;
    for (const FCandidate& Job : Requests)
    {
        const FString Path=FPaths::Combine(Root,RegionFolder(Job.Level),
            FString::Printf(TEXT("%d_%d"),Job.Key.X,Job.Key.Y));
        auto Payload=ReadRegion(Path,Job.Key,Range.Horizon ? Job.Level : 0,Job.Level==KoopScenery::Streets,bShelter);
        if (!Payload.IsValid()) continue;
        Payload->Level=Job.Level;
        if (Job.Level==KoopScenery::Streets && FPaths::FileExists(Path+TEXT(".ksg")))
            Payload->Signs=Path+TEXT(".ksg");
        for (const auto& Set : Payload->Props) Decoded+=Set.Transforms.GetAllocatedSize();
        if (Payload->ReliefSource) Decoded+=int64(Payload->ReliefSource->Bytes());
        for (const auto& Pair : Payload->Data)
            Decoded+=Pair.Value.ProcVertexBuffer.GetAllocatedSize()+Pair.Value.ProcIndexBuffer.GetAllocatedSize();
        Result.Add(MoveTemp(Payload));
        if (Job.Level==KoopScenery::Streets || Result.Num()>=16 || Decoded>=12*1024*1024) break;
    }
    return Result;
}

// Lifetime belongs to the tile that owns the instances. Panning across
// the country must not leave a trail of weak lamps in a global array.
struct FSiteLight
{
    TWeakObjectPtr<UMaterialInstanceDynamic> Material;
    KoopLandmark::Light Light;
    bool bVertexLight=false, bNightOnly=false;
    void Apply(uint32 Phase,float Night) const
    {
        if (auto* Mat=Material.Get())
        {
            const auto Tint=Light.At(Phase);
            Mat->SetScalarParameterValue(TEXT("LensR"),Tint.R);
            Mat->SetScalarParameterValue(TEXT("LensG"),Tint.G);
            Mat->SetScalarParameterValue(TEXT("LensB"),Tint.B);
            if (bVertexLight)
                Mat->SetScalarParameterValue(TEXT("LensTint"),bNightOnly && Phase<2u ? 0.f : 1.f);
            Mat->SetScalarParameterValue(TEXT("Night"),Phase<3u?1.f:Night);
        }
    }
};

// Only the previous, departed or cancelled surface reaches this point.
// Movement, temporary hiding and relief blending keep their original data.
enum class ETileExit : uint8 { Replaced, MovedOut, Cancelled, Session, Horizon, Room };
void RetireTile(TWeakObjectPtr<UProceduralMeshComponent>& Component,ETileExit Reason)
{
    SIZE_T Before=0;
    const SIZE_T Released=KoopMeshLifetime::Retire(Component,&Before);
    if (!Before) return;
    CSV_CUSTOM_STAT(KoopWorld,KwrRetiredKiB,float(Before)/1024.f,ECsvCustomStatOp::Accumulate);
    CSV_CUSTOM_STAT(KoopWorld,KwrReleasedKiB,float(Released)/1024.f,ECsvCustomStatOp::Accumulate);
    if (!Released) return;
    switch (Reason)
    {
    case ETileExit::Replaced:
        CSV_CUSTOM_STAT(KoopWorld,KwrReplaceKiB,float(Released)/1024.f,ECsvCustomStatOp::Accumulate);
        break;
    case ETileExit::MovedOut:
        CSV_CUSTOM_STAT(KoopWorld,KwrDepartKiB,float(Released)/1024.f,ECsvCustomStatOp::Accumulate);
        break;
    case ETileExit::Cancelled:
        CSV_CUSTOM_STAT(KoopWorld,KwrCancelKiB,float(Released)/1024.f,ECsvCustomStatOp::Accumulate);
        break;
    case ETileExit::Session:
        CSV_CUSTOM_STAT(KoopWorld,KwrSessionKiB,float(Released)/1024.f,ECsvCustomStatOp::Accumulate);
        break;
    case ETileExit::Horizon:
        CSV_CUSTOM_STAT(KoopWorld,KwrHorizonKiB,float(Released)/1024.f,ECsvCustomStatOp::Accumulate);
        break;
    case ETileExit::Room:
        CSV_CUSTOM_STAT(KoopWorld,KwrRoomKiB,float(Released)/1024.f,ECsvCustomStatOp::Accumulate);
        break;
    }
}

struct FLoadedRegion
{
    KoopCanopy::FData Shelter;
    FGround Ground;
    TUniquePtr<KoopShop::Fronts> ShopFronts;
    KoopSea::FProfile Sea;
    KoopSeaLights::FCatalog SeaLights;
    KoopWindFarms::FCatalog WindFarms;
    KoopTurf::FField Turf;
    FLinearColor CoverSeason=FLinearColor::Black;
    KoopSigns::FRegion Signs;
    TArray<FKoopForest> Forests;
    int32 FixedTrees=0;
    bool bRefined=false;
    int32 Level = KoopScenery::Empty;
    TArray<FStreetHead> Streets;
    TArray<FLocalLamp> LocalLamps;
    TArray<FSiteLight> SiteLights;
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    // Child components share the tile transform. Each has independent
    // visibility and shadow bounds rather than the entire 41 km skyline.
    TArray<TWeakObjectPtr<UProceduralMeshComponent>> Neighbourhoods;
    TArray<KoopWalkSight::FSection> Sight;
    TArray<KoopWalkSight::FSection> RailSolid,RailNet;
    TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> Props;
    TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> Lawn;
    void Move(const FVector& By)
    {
        Signs.Move(By);
        if (Mesh.IsValid()) Mesh->SetWorldLocation(By);
        for (auto& Batch : Props) if (Batch.IsValid()) Batch->SetWorldLocation(By);
    }
    void Dispose(ETileExit Reason)
    {
        CSV_SCOPED_TIMING_STAT(KoopWorld,Dispose);
        Signs.Release();
        LocalLamps.Reset();
        SiteLights.Reset();
        // These bounds hold weak component references. Canopy and relief
        // workers use independent source data, never the section buffers.
        Sight.Reset();
        RailSolid.Reset();
        RailNet.Reset();
        for (auto& Part : Neighbourhoods) RetireTile(Part,Reason);
        Neighbourhoods.Reset();
        RetireTile(Mesh,Reason);
        for (auto& Batch : Props) if (Batch.IsValid()) Batch->DestroyComponent();
    }
};

struct FTileUpload
{
    FLoadedRegion Prepared;
    TSharedPtr<FStreamableHandle> Art;
    KoopScenery::UploadCursor Cursor;
    KoopScenery::Registration Registration;
    TMap<FIntVector,int32> Groups;
    int32 Mode=0,WideMode=0;
    double Started=0., MaxSlice=0.;
    int32 Ticks=0;
#if WITH_EDITOR
    TArray<TWeakObjectPtr<UStaticMesh>,TInlineAllocator<4>> Compiling;
    KoopScenery::CompileBudget Compile;
    bool bChecked=false;

    void Observe(UObject* Object)
    {
        if (auto* Mesh=Cast<UStaticMesh>(Object))
            if (Mesh->IsCompiling()) Compiling.AddUnique(TWeakObjectPtr<UStaticMesh>(Mesh));
    }
#endif
    bool PropsReady()
    {
        if (Art && !Art->HasLoadCompleted()) return false;
#if WITH_EDITOR
        if (Compile.Finished) return true;
        // Reading a locked material or bounds property would otherwise
        // synchronously finish compilation on the game thread. Check only
        // this upload's preferred tier, including meshes already in memory.
        if (!bChecked)
        {
            if (Art) Art->ForEachLoadedAsset([this](UObject* Object){ Observe(Object); });
            bChecked=true;
        }
        Compiling.RemoveAllSwap([](const TWeakObjectPtr<UStaticMesh>& Ref)
            { return !Ref.IsValid() || !Ref->IsCompiling(); },EAllowShrinking::No);
        const bool bBusy=!Compiling.IsEmpty();
        const double Now=FPlatformTime::Seconds();
        if (!Compile.Ready(bBusy,TileCompileFrames.GetValueOnGameThread(),Now))
        {
            CSV_CUSTOM_STAT(KoopWorld,TileCompileDeferrals,1,ECsvCustomStatOp::Accumulate);
            return false;
        }
        if (Compile.Deferred)
        {
            CSV_CUSTOM_STAT(KoopWorld,TileCompileDelayMs,(Now-Compile.Started)*1000.,ECsvCustomStatOp::Accumulate);
        }
        if (bBusy)
        {
            CSV_CUSTOM_STAT(KoopWorld,TileCompileFallbacks,Compiling.Num(),ECsvCustomStatOp::Accumulate);
        }
#endif
        return true;
    }
};

void SetRelief(UProceduralMeshComponent& Mesh,const KoopEdges::Surface& Shape)
{
    FProcMeshSection SectionData;
    SectionData.bEnableCollision=false;
    SectionData.bSectionVisible=true;
    SectionData.ProcVertexBuffer.SetNum(int32(Shape.Points.size()));
    for (int32 I=0;I<SectionData.ProcVertexBuffer.Num();++I)
        BuildVertex(SectionData,I,Shape.Points[I]);
    SectionData.ProcIndexBuffer.Append(Shape.Indices.data(),int32(Shape.Indices.size()));
    Mesh.SetProcMeshSection(0,SectionData);
}

struct FReliefShift
{
    struct FPart
    {
        FIntPoint Key;
        KoopRelief::Blend Shape;
        TArray<FVector> Positions;
    };
    std::array<FPart,9> Parts;
    FIntPoint Key;
    double Started=0.,Peak=0.,Total=0.;
    int32 Ticks=0;
    bool Touches(FIntPoint Other) const
    {
        // Each changed tile can in turn cause its eight neighbours to join.
        return FMath::Abs(Key.X-Other.X)<=2 && FMath::Abs(Key.Y-Other.Y)<=2;
    }
};

// One outer surface beyond the normal Vista set, independent of the
// District and street queues. Reuse it for a one-cell move only. This is
// also the overlap width reserved in the worker and the Vista cache.
struct FOuterRelief
{
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    FIntPoint Key=FIntPoint::ZeroValue;
    TFuture<FIncoming> Reading;
    double Next=0.;
    void Release()
    {
        RetireTile(Mesh,ETileExit::Horizon);
    }
    void Rebase(FIntPoint Centre)
    {
        Next=0.;
        if (!Mesh.IsValid()) return;
        if (FMath::Abs(Centre.X-Key.X)>1 || FMath::Abs(Centre.Y-Key.Y)>1) Release();
        else Mesh->SetWorldLocation(FrameOffset(Key,Centre));
    }
};

bool JsonVector(const FJsonLink& Obj, const TCHAR* Name, FVector& Output)
{
    const TArray<TSharedPtr<FJsonValue>>* Values = nullptr;
    if (!Obj.IsValid() || !Obj->TryGetArrayField(Name,Values) || Values->Num() != 3) return false;
    double A[3];
    for (int32 I=0; I<3; ++I)
        if (!(*Values)[I]->TryGetNumber(A[I]) || !FMath::IsFinite(A[I])) return false;
    Output = FVector(A[0],A[1],A[2]);
    return true;
}

KoopLandmark::Schedule SiteClock(const FJsonLink& Row)
{
    KoopLandmark::Schedule Clock;
    const FJsonLink* Light=nullptr;
    FVector Ramp;
    if (Row->TryGetObjectField(TEXT("light"),Light) && Light && JsonVector(*Light,TEXT("ramp"),Ramp))
    {
        double Power=0.;
        const bool bOverride=(*Light)->HasField(TEXT("power"));
        if (!bOverride || (*Light)->TryGetNumberField(TEXT("power"),Power))
            Clock.Set(Ramp.X,Ramp.Y,Ramp.Z,bOverride,Power);
    }
    return Clock;
}

bool BindSiteLight(const FJsonLink& Part,const KoopLandmark::Schedule& Clock,const FVector& Glow,
                   KoopLandmark::Light& Light)
{
    FVector Color;
    double Strength;
    if (!JsonVector(Part,TEXT("lampTint"),Color) || !Part->TryGetNumberField(TEXT("lampPower"),Strength))
        return false;
    const double Tint[3]={Color.X,Color.Y,Color.Z};
    const double Original[3]={Glow.X,Glow.Y,Glow.Z};
    if (Part->HasField(TEXT("lampRamp")))
    {
        // Procedural stone, glass, timber and lamps share geometry between
        // times of day, but each finish has its own source intensities.
        FVector Levels;
        KoopLandmark::Schedule Finish;
        if (!JsonVector(Part,TEXT("lampRamp"),Levels) || !Finish.Set(Levels.X,Levels.Y,Levels.Z,false,0.)) return false;
        return Light.Bind(Finish,Tint,Strength,Original);
    }
    return Light.Bind(Clock,Tint,Strength,Original);
}
}

using namespace KoopLiveInternal;

struct FKoopLiveView
{
    KoopFitting::FDisplay Outfit;
    KoopCrowd::FView Crowd;
    KoopPosePrefetch::FWindow PoseWindow;
    KoopPassers::FLayer Passers;
    FString Folder, LibraryRevision;
    FIntPoint Centre = FIntPoint::ZeroValue;
    TMap<FIntPoint,FLoadedRegion> Loaded;
    double SignAt=0.;
    int32 StartForest=0;
    TMap<FString,FJsonLink> Catalog;
    TMap<FString,FString> TransportArt;
    struct FServicePaint
    {
        uint32 Kind=0;
        FSoftObjectPath Path;
        TSharedPtr<FStreamableHandle> Load;
        TWeakObjectPtr<UMaterialInstanceDynamic> Dynamic;
        FVector Last=FVector(-1,-1,-1);
    };
    TMap<uint32,FServicePaint> VehiclePaint;
    void ReadPaint(const FJsonLink& Manifest)
    {
        auto& Rail=VehiclePaint.Add(1u);
        Rail.Kind=1;
        const FString Car=TEXT("M_V4_rail_Front")+KoopSurfaces::Suffix();
        Rail.Path=FSoftObjectPath(TEXT("/Game/KOOP/Generated/V4/")+Car+TEXT(".")+Car);
        const TArray<TSharedPtr<FJsonValue>>* Rows=nullptr;
        if (!Manifest->TryGetArrayField(TEXT("liveries"),Rows) || !Rows || Rows->Num()>64) return;
        for (const auto& Value:*Rows)
        {
            const auto Part=Value->AsObject();
            if (!Part) continue;
            const int32 Id=Part->GetIntegerField(TEXT("id"));
            const int32 Kind=Part->GetIntegerField(TEXT("kind"));
            const FString Key=Part->GetStringField(TEXT("surfaceKey"));
            if (Id<1 || Kind<2 || Kind>4 || Key.Len()!=24 || VehiclePaint.Contains(Id)) continue;
            bool bValid=true;
            for (const TCHAR C:Key) if (!FChar::IsHexDigit(C)) bValid=false;
            if (!bValid) continue;
            const FString Name=TEXT("M_V4_prop_Front_P")+Key;
            auto& Item=VehiclePaint.Add(Id);
            Item.Kind=Kind;
            Item.Path=FSoftObjectPath(TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name);
        }
    }
    UMaterialInterface* PaintVehicle(AKoopController* Owner,const KoopTransport::Paint& Info,uint32 Kind)
    {
        auto* Style=VehiclePaint.Find(Info.Id);
        if (!Style || Style->Kind!=Kind) return nullptr;
        if (!Style->Load)
            Style->Load=UAssetManager::GetStreamableManager().RequestAsyncLoad(Style->Path);
        if (!Style->Load || !Style->Load->HasLoadCompleted()) return nullptr;
        if (!Style->Dynamic.IsValid())
        {
            auto* Parent=Cast<UMaterialInterface>(Style->Load->GetLoadedAsset());
            if (!Parent) return nullptr;
            auto* Dynamic=UMaterialInstanceDynamic::Create(Parent,Owner);
            if (!Dynamic) return nullptr;
            Dynamic->SetScalarParameterValue(TEXT("SurfaceRoughness"),Kind==1 ? .55f : .42f);
            Dynamic->SetScalarParameterValue(TEXT("SurfaceMetal"),Kind==1 ? .15f : .12f);
            // The original lamp already includes today's sun and time.
            Dynamic->SetScalarParameterValue(TEXT("Night"),1.f);
            Style->Dynamic=Dynamic;
            Style->Last=FVector(-1,-1,-1);
        }
        const FVector Glow(Info.Glow.X,Info.Glow.Y,Info.Glow.Z);
        if (Glow!=Style->Last)
        {
            if (Kind==1) Style->Dynamic->SetScalarParameterValue(TEXT("Night"),Info.Glow.X);
            else
            {
                Style->Dynamic->SetScalarParameterValue(TEXT("LensR"),Info.Glow.X);
                Style->Dynamic->SetScalarParameterValue(TEXT("LensG"),Info.Glow.Y);
                Style->Dynamic->SetScalarParameterValue(TEXT("LensB"),Info.Glow.Z);
            }
            Style->Last=Glow;
        }
        return Style->Dynamic.Get();
    }
    TSet<FString> UnavailableArt;
    TMap<FString,TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>>> Actors;
    TMap<FString,TArray<FPartMotion>> Motions;
    TMap<int32,TWeakObjectPtr<UMaterialInstanceDynamic>> Materials;
    TMap<FString,TWeakObjectPtr<UMaterialInstanceDynamic>> BankPalette;
    TMap<FString,TWeakObjectPtr<UMaterialInstanceDynamic>> TreePalette;
    KoopTreeWind::Bend SampledWind,AppliedWind;
    FLinearColor SeaAir=FLinearColor::Black,LastSeaAir=FLinearColor::Black;
    FLinearColor LastCover=FLinearColor::Black;
    TWeakObjectPtr<UMaterialInstanceDynamic> SeaSurface;
    FIntPoint SeaOrigin=FIntPoint(INT32_MAX,INT32_MAX);
    float WindLens=0.f;
    TArray<FLocalLamp> Lamps;
    uint32 SitePhase=3u;
    TArray<TWeakObjectPtr<UPointLightComponent>> Bulbs;
    TArray<TWeakObjectPtr<USpotLightComponent>> StreetPool;
    KoopStreet::StreetLights StreetPlan;
    KoopShop::FLayer ShopLights;
    TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> StreetProps[2];
    TArray<uint8> StreetStamp;
    TArray<FStreetHead> DynamicHeads;
    void Fixtures(AKoopController* Owner,const KoopStreet::Batch& Layout);
    TMap<FString,FVehicleLenses> Optics;
    TArray<TWeakObjectPtr<USpotLightComponent>> CarPool;
    double StreetAt = 0;
    TWeakObjectPtr<UProceduralMeshComponent> Room;
    KoopTransport::FView Transport;
    KoopActivity::FView Activities;
    KoopScene::FView Secondary;
    KoopDistrict::FView Districts;
    TFuture<FIncoming> Furniture;
    uint32 RoomSerial = 0;
    float Night = 0, Wet = 0, Snow = 0, RainRate = 0;
    float WindowRates[4]={.36f,0.f,.36f,.36f};
    FLinearColor RecessSun = FLinearColor::Black;
    KoopWeather::FShower Shower;
    KoopMeadow::FLayer Meadow;
    KoopTurf::FLayer Understory;
    KoopCanopy::FLayer Exposure;
    TStrongObjectPtr<UMaterialInterface> TurfMaterial;
    KoopMeadow::Header MeadowInfo{};
    TStrongObjectPtr<UMaterialInterface> MeadowMaterial,PaintMaterial;
    bool bHideLawn=false;
    KoopSky::FCatalogue Stars;
    KoopSeaLights::FLayer Beacons;
    KoopWalkSight::Return WalkBoom;
    KoopWalkSight::Chase RailBoom;
    TWeakObjectPtr<UMaterialInstanceDynamic> RailMask;
    bool bRailActive=false;
    TStrongObjectPtr<UMaterialInterface> BeaconMaterial;
    TStrongObjectPtr<UMaterialInterface> TurbineMaterial;
    KoopWindFarms::FLayer Turbines;
    KoopWindFarms::Weather WindState{};
    FVector Observer=FVector::ZeroVector,BeaconEye=FVector::ZeroVector;
    double BeaconMs=0.;
    float BeaconGlow=0.f,BeaconMist=0.f;
    bool bCinematic = false;
    bool bInspect = false, bInside = false, bBaseOnly = false, bCutaway = false;
    FKoopSurvey Survey;
    TFuture<FSceneryBatch> Reading;
    FSceneryBatch BatchReady;
    int32 NextRegion = 0;
    KoopScenery::Range Range;
    TWeakObjectPtr<UProceduralMeshComponent> Staging;
    FIncoming Upload;
    FTileUpload TileUpload;
    bool bStageBlocked=false;
    TUniquePtr<FReliefShift> ReliefShift;
    FOuterRelief Outer;
    uint32 LookX = 0, LookY = 0;
    float FractionX = 0, FractionY = 0;
    uint32 Session = 0, Sequence = 0, Last = 0, Mask = 0;
    double ScanAt = 0, KeyAt = 0, Seen = 0;
    bool bCompanion = false;
    uint32 GameRequest = 0, ViewRequest = 0;
    double ViewAt = 0;

    // This private, session-bound message changes focus only. The original
    // local game owns all menus, text entry, purchases and saving.
    bool ShowGame(uint32 Serial)
    {
        if (!bCompanion || !Session) return false;
        TArray<uint8> Record;
        Record.Append(reinterpret_cast<const uint8*>("KWV1"),4);
        Record.Append(reinterpret_cast<const uint8*>(&Session),4);
        Record.Append(reinterpret_cast<const uint8*>(&Serial),4);
        const FString File = FPaths::Combine(Folder,TEXT("Game.kwv"));
        const FString Temp = File + TEXT(".partial");
        return FFileHelper::SaveArrayToFile(Record,*Temp) && IFileManager::Get().Move(*File,*Temp,true);
    }
    bool SwitchView(AKoopController* Owner, UGameViewportClient* Client, bool bFocused, double Now)
    {
        if (!bCompanion || !Client || !Session) return false;
        if (bFocused && Owner->WasInputKeyJustPressed(EKeys::F8))
        {
            Controls(Owner,Now,true);
            if (ShowGame(++GameRequest))
            {
                if (const auto Window=Client->GetWindow()) Window->Minimize();
            }
            return true;
        }
        if (Now<ViewAt) return false;
        ViewAt=Now+.1;
        const FString File = FPaths::Combine(Folder,TEXT("Unreal.kwv"));
        TArray<uint8> Record;
        if (IFileManager::Get().FileSize(*File)!=12 ||
            !FFileHelper::LoadFileToArray(Record,*File) || Record.Num()!=12 ||
            FMemory::Memcmp(Record.GetData(),"KWV1",4) ||
            FMemory::Memcmp(Record.GetData()+4,&Session,4)) return false;
        uint32 Serial=0;
        FMemory::Memcpy(&Serial,Record.GetData()+8,4);
        if (Serial<=ViewRequest) return false;
        ViewRequest=Serial;
        if (const auto Window=Client->GetWindow())
        {
            if (Window->IsWindowMinimized()) Window->Restore();
            Window->BringToFront(true);
        }
        return true;
    }

    FString PeopleFolder() const
    {
        return Survey.Count ? FPaths::Combine(Folder,FString::Printf(TEXT("View%02d"),Survey.Index)) : Folder;
    }
    UStaticMesh* NatureModel(const TCHAR* Name) const
    {
        const auto Group=Catalog.FindRef(Name);
        if (!Group) return nullptr;
        for (const auto& Entry:Group->GetArrayField(TEXT("variants")))
        {
            const auto Variant=Entry->AsObject();
            if (Variant->GetStringField(TEXT("tier"))!=TEXT("base")) continue;
            const auto& Parts=Variant->GetArrayField(TEXT("parts"));
            if (Parts.Num()==1) return KoopSurfaces::LoadPart(*Parts[0]->AsObject());
        }
        return nullptr;
    }
    void UpdateBeacons(AKoopController* Owner)
    {
        Turbines.Draw(Owner,Loaded,Centre,Observer,WindState,BeaconGlow,bInspect,
            WindFarms.GetValueOnGameThread()>0 ? TurbineMaterial.Get() : nullptr,
            [this](const TCHAR* Name){return NatureModel(Name);});
        if (!Beacons.Mesh.IsValid() && (!BeaconMaterial.IsValid() || !KoopSeaLights::On(BeaconGlow))) return;
        // The source rotates by UTC seconds since midnight. Freeze the phase
        // in inspection views so multiple renders and different GPUs agree.
        const double Ms=bInspect ? BeaconMs : FDateTime::UtcNow().GetTimeOfDay().GetTotalMilliseconds();
        Beacons.Draw(Owner,Loaded,Centre,Observer,BeaconEye,Ms,
            SeaBeacons.GetValueOnGameThread()>0 ? BeaconGlow : 0.f,BeaconMist,BeaconMaterial.Get());
    }
    FVector RailCamera(const KoopLive::Frame& F,const FVector& Eye,double Now,bool bFree)
    {
        const int32 Mode=RailCameraMode.GetValueOnGameThread();
        if (F.Mode!=2 || Mode<=0 || RailSightMode.GetValueOnGameThread()<=0 || bFree || bInspect || F.Inside)
        {
            RailBoom={};
            return Eye;
        }
        const FVector Target=LivePoint(F.Player)+FVector(0.,0.,93.);
        const FVector Delta=Eye-Target;
        const double Request=Delta.Size();
        if (Request<=360. || Request>=1800. || FVector::DotProduct(Delta,LivePoint(F.View.Ahead))>-.94*Request)
        {
            RailBoom={};
            return Eye;
        }
        // Test the centre and both sides of the near plane against
        // the actual two-sided rail sections, including adjacent cells.
        double Limit=Request;
        const FVector Edge=FVector(-Delta.Y,Delta.X,0.).GetSafeNormal()*18.;
        for (int32 X=-1;X<=1;++X) for (int32 Y=-1;Y<=1;++Y)
        {
            const auto Key=Centre+FIntPoint(X,Y);
            const auto* Region=Loaded.Find(Key);
            if (!Region || (Region->RailSolid.IsEmpty() && Region->RailNet.IsEmpty())) continue;
            const FVector Offset=FrameOffset(Key,Centre);
            for (int32 J=-1;J<=1;++J)
            {
                const FVector Shift=Edge*double(J)-Offset;
                KoopWalkSight::Segment Ray(KoopWalkSight::Position(Target+Shift),KoopWalkSight::Position(Eye+Shift));
                Ray.Limit=Limit;
                for (const auto& Part:Region->RailSolid) Part.Test(Ray);
                for (const auto& Part:Region->RailNet) Part.Test(Ray);
                if (Ray.Limit<Limit-.01) Limit=Ray.Limit;
            }
        }
        if (Limit>=Request && !RailBoom.Active) return Eye;
        const auto* Rig=Optics.Find(FString(TEXT("fleet/"))+UTF8_TO_TCHAR(F.Model));
        const double Body=Rig ? FMath::Max(FMath::Abs(Rig->Head.X),FMath::Abs(Rig->Tail.X)) : 285.;
        const bool bWas=RailBoom.Active;
        const double Reach=RailBoom.Fit(KoopWalkSight::Position(Target-FrameOffset(FIntPoint::ZeroValue,Centre)),
            Request,Limit,Body,Now);
        if (Mode>1 && (bWas!=RailBoom.Active || (!bWas && Limit<Request && !bRailActive)))
            UE_LOG(LogTemp,Display,TEXT("KOOP_RAIL_BOOM %d_%d active=%d request=%.2f reach=%.2f"),
                Centre.X,Centre.Y,int32(RailBoom.Active),Request,Reach);
        return RailBoom.Active ? Target+Delta*(Reach/Request) : Eye;
    }
    void FitRailSight(const KoopLive::Frame& F,const FVector& Eye,bool bFree)
    {
        auto* BarrierMaterial=RailMask.Get();
        if (!BarrierMaterial) { bRailActive=false;return; }
        const int32 Mode=RailSightMode.GetValueOnGameThread();
        const bool bDrive=F.Mode==2;
        const float Scale=bDrive ? 1.f : F.PlayerScale;
        const auto Target=LivePoint(F.Player)+FVector(0.,0.,93.*Scale);
        const auto Delta=Eye-Target;
        const double Reach=Delta.Size();
        bool bIntersects=false;
        float Radius=52.f*Scale;
        if (Mode>0 && !bFree && !bInspect && !F.Inside && !WalkBoom.Hidden &&
            (bDrive || (F.Mode==1 && WalkSight.GetValueOnGameThread()>0)) &&
            Reach>130. && Reach<1800. && FVector::DotProduct(Delta,LivePoint(F.View.Ahead))<-.85*Reach)
        {
            // Test actual triangles at the chest, head, waist and shoulders.
            // Only a crossing on a live third person ray can open the mask.
            const auto Side=FVector(-Delta.Y,Delta.X,0.).GetSafeNormal();
            bool bSized=false;
            for (int32 X=-1;X<=1 && !bIntersects;++X) for (int32 Y=-1;Y<=1 && !bIntersects;++Y)
            {
                const auto Key=Centre+FIntPoint(X,Y);
                const auto* Region=Loaded.Find(Key);
                if (!Region || (Region->RailSolid.IsEmpty() && Region->RailNet.IsEmpty())) continue;
                if (bDrive && !bSized)
                {
                    // Lens spacing distinguishes the narrower two-wheelers
                    // from cars in existing packs. The margin is estimated.
                    const auto* Rig=Optics.Find(FString(TEXT("fleet/"))+UTF8_TO_TCHAR(F.Model));
                    Radius=Rig ? FMath::Clamp(float(FMath::Abs(Rig->Head.Y))+55.f,60.f,145.f) : 118.f;
                    bSized=true;
                }
                const FVector Offset=FrameOffset(Key,Centre);
                auto Blocked=[&](const FVector& Point)
                {
                    KoopWalkSight::Segment Ray(KoopWalkSight::Position(Point-Offset),KoopWalkSight::Position(Eye-Offset));
                    for (const auto& Part:Region->RailSolid) Part.Test(Ray);
                    for (const auto& Part:Region->RailNet) Part.Test(Ray);
                    return Ray.Limit<Ray.Length;
                };
                const auto Across=Side*(Radius*.59);
                const auto Up=FVector(0.,0.,(bDrive ? 46. : 65.)*Scale);
                bIntersects=Blocked(Target) || Blocked(Target+Up) || Blocked(Target-Up) ||
                    Blocked(Target+Across) || Blocked(Target-Across);
            }
        }
        if (bIntersects)
        {
            BarrierMaterial->SetVectorParameterValue(TEXT("RailFocus"),
                FLinearColor(float(Target.X),float(Target.Y),float(Target.Z),Radius));
            BarrierMaterial->SetVectorParameterValue(TEXT("RailEye"),
                FLinearColor(float(Eye.X),float(Eye.Y),float(Eye.Z),98.f*Scale));
        }
        else if (bRailActive)
            BarrierMaterial->SetVectorParameterValue(TEXT("RailFocus"),FLinearColor::Transparent);
        if (Mode>1 && bIntersects!=bRailActive)
            UE_LOG(LogTemp,Display,TEXT("KOOP_RAIL_SIGHT %d_%d active=%d reach=%.2f radius=%.2f"),
                Centre.X,Centre.Y,int32(bIntersects),Reach,Radius);
        bRailActive=bIntersects;
    }
    FVector FitCamera(const KoopLive::Frame& F,double Now,bool bFree)
    {
        const FVector Eye=LivePoint(F.View.Eye);
        const FVector Target=LivePoint(F.Player)+FVector(0,0,146.);
        const FVector Delta=Eye-Target;
        const double Request=Delta.Size();
        const int32 Mode=WalkSight.GetValueOnGameThread();
        if (Mode<=0 || bInspect || bFree || F.Mode!=1 || F.Inside || Request<39. || Request>1000. ||
            FVector::DotProduct(LivePoint(F.View.Ahead),Delta)>-.997*Request)
        {
            WalkBoom={};
            return Eye;
        }
        double Limit=Request;
        // A boom crossing a tile edge can hit geometry in the next square.
        for (int32 X=-1;X<=1;++X) for (int32 Y=-1;Y<=1;++Y)
        {
            const auto Key=Centre+FIntPoint(X,Y);
            const auto* Region=Loaded.Find(Key);
            if (!Region || (Region->Sight.IsEmpty() && Region->RailSolid.IsEmpty())) continue;
            const auto Offset=FrameOffset(Key,Centre);
            KoopWalkSight::Segment Ray(KoopWalkSight::Position(Target-Offset),KoopWalkSight::Position(Eye-Offset));
            Ray.Limit=Limit;
            for (const auto& Part:Region->Sight) Part.Test(Ray);
            if (RailSightMode.GetValueOnGameThread()<=0 || !RailMask.IsValid())
                for (const auto& Part:Region->RailSolid) Part.Test(Ray);
            Limit=Ray.Limit;
        }
        const double Previous=WalkBoom.Reach;
        const double Reach=WalkBoom.Fit(KoopWalkSight::Position(Target-FrameOffset(FIntPoint::ZeroValue,Centre)),
            Request,Limit,Now);
        if (Mode>1 && FMath::Abs(Previous-Reach)>10.)
            UE_LOG(LogTemp,Display,TEXT("KOOP_BOOM %d_%d request=%.2f limit=%.2f reach=%.2f hidden=%d"),
                Centre.X,Centre.Y,Request,Limit,Reach,int32(WalkBoom.Hidden));
        return Target+Delta*(Reach/Request);
    }
    void InviteLayers()
    {
        if (bBaseOnly) return;
        Crowd.Attach(PeopleFolder(),Session);
        Crowd.Phones.Bind(Catalog.FindRef(TEXT("handheld/phone")));
        Passers.Attach(OptionalFinish(TEXT("passers")),Crowd);
        uint32 Features=KoopLayers::Supported(Crowd.Ready,Crowd.HasFaces,Crowd.HasWalks,true);
        if (Catalog.Contains(TEXT("nature/lawn"))) MeadowMaterial.Reset(OptionalFinish(TEXT("meadow")));
        if (Catalog.Contains(TEXT("nature/lawn")) && Catalog.Contains(TEXT("nature/hill-grass")))
            TurfMaterial.Reset(OptionalFinish(TEXT("turf")));
        PaintMaterial.Reset(OptionalFinish(TEXT("vehicleTint")));
        BeaconMaterial.Reset(OptionalFinish(TEXT("beacon")));
        if (Catalog.Contains(TEXT("nature/wind-turbine"))) TurbineMaterial.Reset(OptionalFinish(TEXT("windTurbine")));
        if (!TurbineMaterial.IsValid()) Features&=~uint32(KoopLayers::TurbineData);
        if (!MeadowMaterial.IsValid()) Features&=~uint32(KoopLayers::MeadowData);
        if (!PaintMaterial.IsValid()) Features&=~uint32(KoopLayers::VehicleTintData);
        if (!Secondary.Available()) Features&=~uint32(KoopLayers::SceneData);
        if (!Catalog.Contains(TEXT("fixtures/bus-canopy")) || !Catalog.Contains(TEXT("fixtures/campus-led")))
            Features&=~uint32(KoopLayers::StreetData);
        TArray<uint8> Ack;
        Ack.Append(reinterpret_cast<const uint8*>("KXA1"),4);
        Ack.Append(reinterpret_cast<const uint8*>(&Session),4);
        Ack.Append(reinterpret_cast<const uint8*>(&Features),4);
        const FString Out=FPaths::Combine(Folder,TEXT("Features.kxl"));
        const FString Temp=Out+TEXT(".partial");
        if (!FFileHelper::SaveArrayToFile(Ack,*Temp) || !IFileManager::Get().Move(*Out,*Temp,true))
            UE_LOG(LogTemp,Warning,TEXT("KOOP_LINK no layer acknowledgement, keeping base view"));
    }

    void UpdateOcclusion(AKoopController* Owner,double Now)
    {
        CSV_SCOPED_TIMING_STAT(KoopWorld,SkyAccess);
        const float Strength=bCinematic && !bBaseOnly && !bInside && !bCutaway ?
            SkyOcclusion.GetValueOnGameThread() : 0.f;
        Exposure.Update(Loaded,Centre,Owner->GetPawn()->GetActorLocation(),Now,Strength,
            Materials.FindRef(int32(KoopLive::Surface::Terrain)).Get(),
            Materials.FindRef(int32(KoopLive::Surface::Road)).Get());
    }

    void UpdateMeadow(AKoopController* Owner)
    {
        CSV_SCOPED_TIMING_STAT(KoopWorld,Foliage);
        const bool bShow=!bBaseOnly && !bInside && !bCutaway && Snow<=.08f;
        const bool bPatch=Meadow.Draw(Owner,Folder,MeadowInfo,Centre,Owner->GetPawn()->GetActorLocation(),
            bShow && NearMeadow.GetValueOnGameThread()>0,MeadowMaterial.Get());
        const bool bHide=bPatch || !bShow;
        Understory.Draw(Owner,Loaded,Centre,Owner->GetPawn()->GetActorLocation(),
            bShow && TurfDetail.GetValueOnGameThread()>0,Wet,Snow,TurfMaterial.Get(),
            [this](const TCHAR* Name){return NatureModel(Name);});
        if (bHide==bHideLawn) return;
        bHideLawn=bHide;
        // Independent of staging and indoor visibility. Never reveal a tile
        // whose geometry or source props have not finished uploading.
        for (auto& Pair:Loaded)
            for (auto& Patch:Pair.Value.Lawn)
                if (Patch.IsValid()) Patch->SetHiddenInGame(bHide);
    }

    void PumpLayers(AKoopController* Owner)
    {
        CSV_SCOPED_TIMING_STAT(KoopWorld,Layers);
        if (Activities.Pending.IsValid() && Activities.Pending.IsReady())
        {
            Activities.Pump(Owner,Surface(Owner,KoopLive::Surface::Model));
            Activities.Dispatch(Folder);
        }
        Districts.Pump(Owner,Wet);
        Secondary.Pump(Owner,Folder,KoopLiveInternal::BuildVertex);
    }

    void ClearRoom()
    {
        RetireTile(Room,ETileExit::Room);
        for (const auto& Bulb : Bulbs) if (Bulb.IsValid()) Bulb->DestroyComponent();
        Bulbs.Empty();
        Furniture = TFuture<FIncoming>();
        RoomSerial = 0;
    }
    void Remove()
    {
        Exposure.Reset();
        ReliefShift.Reset();
        Outer.Release();
        Outer.Reading=TFuture<FIncoming>();
        Outfit.Clear();
        Passers.Reset();
        PoseWindow.Clear();
        Crowd.Clear();
        Transport.Clear();
        Activities.Clear();
        Secondary.Clear();
        // ReadPaint and Districts.Read run once per pack, before the
        // first session. Release the bindings and keep both catalogues.
        for (auto& Pair:VehiclePaint)
        {
            Pair.Value.Dynamic.Reset();
            Pair.Value.Load.Reset();
            Pair.Value.Last=FVector(-1,-1,-1);
        }
        Districts.ClearSession();
        UnavailableArt.Empty();
        Shower.Clear();
        Meadow.Clear();
        MeadowInfo={};
        MeadowMaterial.Reset();
        Understory.Clear();
        TurfMaterial.Reset();
        PaintMaterial.Reset();
        bHideLawn=false;
        Stars.Clear();
        Beacons.Clear();
        Turbines.Clear();
        WindState={};
        TurbineMaterial.Reset();
        WalkBoom={};
        RailBoom={};
        RailMask.Reset();
        bRailActive=false;
        BeaconMaterial.Reset();
        BeaconGlow=0.f;
        ClearRoom();
        for (auto& Spot : StreetPool) if (Spot.IsValid()) Spot->DestroyComponent();
        StreetPool.Empty();
        StreetPlan=KoopStreet::StreetLights{};
        ShopLights.Release();
        for (auto& Set : StreetProps)
        {
            for (auto& Part : Set) if (Part.IsValid()) Part->DestroyComponent();
            Set.Reset();
        }
        StreetStamp.Reset();
        DynamicHeads.Reset();
        for (auto& Spot : CarPool) if (Spot.IsValid()) Spot->DestroyComponent();
        CarPool.Empty();
        StreetAt = 0;
        for (auto& Pair : Loaded) Pair.Value.Dispose(ETileExit::Session);
        Loaded.Empty();
        for (auto& Pair : Actors)
            for (auto& Batch : Pair.Value) if (Batch.IsValid()) Batch->DestroyComponent();
        Actors.Empty();
        Motions.Empty();
        Materials.Empty();
        BankPalette.Empty();
        TreePalette.Empty();
        SeaSurface.Reset();
        SeaOrigin=FIntPoint(INT32_MAX,INT32_MAX);
        SampledWind=AppliedWind=KoopTreeWind::Bend{};
        WindLens=0.f;
        Lamps.Empty();
        SitePhase=3u;
        Reading = TFuture<FSceneryBatch>();
        CancelUpload();
        bStageBlocked=false;
        BatchReady.Reset();
        NextRegion = 0;
        ScanAt = 0;
        bInside = false;
        bCutaway = false;
    }
    void Controls(AKoopController* Owner, double Now, bool bRelease)
    {
        if (!Session || bInspect) return;
        static const FKey Keys[] = { EKeys::W, EKeys::A, EKeys::S, EKeys::D, EKeys::LeftShift,
            EKeys::SpaceBar, EKeys::LeftControl, EKeys::F, EKeys::G, EKeys::E };
        uint32 Bits = 0;
        if (!bRelease) for (int32 I = 0; I < int32(UE_ARRAY_COUNT(Keys)); ++I)
            if (Owner->IsInputKeyDown(Keys[I])) Bits |= 1u << I;
        float X = 0, Y = 0;
        if (!bRelease) Owner->GetInputMouseDelta(X,Y);
        FractionX += X;
        FractionY -= Y;
        const int32 DX = FMath::TruncToInt(FractionX), DY = FMath::TruncToInt(FractionY);
        if (!DX && !DY && Bits == Mask && (Now < KeyAt || bRelease)) return;
        FractionX -= DX;
        FractionY -= DY;
        LookX += uint32(DX);
        LookY += uint32(DY);
        const KoopLive::Input Message = {{'K','W','I','2'},Session,++Sequence,Bits,LookX,LookY};
        TArray<uint8> Bytes;
        Bytes.Append(reinterpret_cast<const uint8*>(&Message),sizeof(Message));
        const FString File = FPaths::Combine(Folder,TEXT("Keys.kwi"));
        const FString Temp = File + TEXT(".partial");
        if (FFileHelper::SaveArrayToFile(Bytes,*Temp) && IFileManager::Get().Move(*File,*Temp,true))
        { Mask = Bits; KeyAt = Now + .10; }
    }
    UMaterialInstanceDynamic* Surface(AKoopController* Owner, KoopLive::Surface Kind, int32 Finish=0)
    {
        // Site finish codes are positive. District paint keys are negative,
        // and ordinary legacy props have no key. Keep the wire enum intact.
        const bool bSite = Finish>=32 && Finish<64;
        const bool bMaskedSite = Finish==39 || Finish==41 || Finish==60;
        const bool bSiteRoof = Finish==45;
        const bool bWire = Finish==61;
        // Rail beds and the upper steel strips have mixed source winding.
        // Preserve DoubleSide for railways without changing other buildings.
        const bool bRail = Finish==59 || Finish==60;
        const int32 Slot=bRail ? 4+int32(bMaskedSite) : bWire ? 3 : bSiteRoof ? 2 : int32(bMaskedSite);
        const int32 Id = bSite ? int32(KoopLive::Surface::Count)+Slot : int32(Kind);
        auto& Weak = Materials.FindOrAdd(Id);
        if (!Weak.IsValid())
        {
            const bool bFacade=Kind==KoopLive::Surface::Wall || Kind==KoopLive::Surface::Glass ||
                Kind==KoopLive::Surface::Shop;
            const TCHAR* Style=bWire ? TEXT("powerWire") : bSiteRoof ? TEXT("siteRoof") :
                bMaskedSite ? TEXT("siteMask") : bSite ? TEXT("localSite") : KoopSurfaces::Name(Kind);
            const FString Legacy=FString::Printf(TEXT("M_V4_%s_%s"),Style,bSiteRoof || bWire || bRail ? TEXT("Both") : TEXT("Front"));
            auto Load=[](const FString& Name)
            {
                const FString Path=TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name;
                return LoadObject<UMaterialInterface>(nullptr,*Path,nullptr,LOAD_NoWarn);
            };
            const bool bVersioned=Id < int32(UE_ARRAY_COUNT(KoopSurfaces::Styles));
            auto* Base=bVersioned && Kind!=KoopLive::Surface::Water && !LibraryRevision.IsEmpty() ?
                Load(Legacy+KoopSurfaces::Suffix()+LibraryRevision) : nullptr;
            if (!Base && (bVersioned || bSite)) Base=Load(Legacy+KoopSurfaces::Suffix());
            if (!Base && bRail) Base=Load(FString::Printf(TEXT("M_V4_%s_Front"),Style)+KoopSurfaces::Suffix());
            if (!Base && bSite) return Surface(Owner,Kind);
            // Older development bakes are still useful for inspection.
            if (!Base && bFacade) Base=Load(Legacy+TEXT("_F1"));
            if (!Base) Base=Load(Legacy);
            if (Base)
            {
                Weak = UMaterialInstanceDynamic::Create(Base,Owner);
                if (Weak.IsValid())
                {
                    ApplyWeather(Weak.Get());
                    if (Kind==KoopLive::Surface::Road || Kind==KoopLive::Surface::Terrain)
                        Exposure.Bind(Weak.Get());
                    if (Kind==KoopLive::Surface::Road && bCinematic)
                        Weak->SetScalarParameterValue(TEXT("RoadDetail"),1.f);
                    if (bFacade) ApplyWindows(Weak.Get());
                }
            }
        }
        return Weak.Get();
    }
    void ApplyWindows(UMaterialInstanceDynamic* Mat) const
    {
        if (bCinematic) Mat->SetVectorParameterValue(TEXT("RecessSun"),RecessSun);
        Mat->SetScalarParameterValue(TEXT("HomeBase"),WindowRates[0]);
        Mat->SetScalarParameterValue(TEXT("HomeSpread"),WindowRates[1]);
        Mat->SetScalarParameterValue(TEXT("OfficeRate"),WindowRates[2]);
        Mat->SetScalarParameterValue(TEXT("RetailRate"),WindowRates[3]);
    }
    void ApplySiteLights() const
    {
        for (const auto& Pair:Loaded)
            for (const auto& Light:Pair.Value.SiteLights) Light.Apply(SitePhase,Night);
    }
    void Windows(const KoopLayers::Frame& Layers, const FLinearColor& Ray)
    {
        if (SitePhase!=Layers.LandmarkPhase)
        {
            SitePhase=Layers.LandmarkPhase;
            ApplySiteLights();
        }
        FMemory::Memcpy(Districts.Levels,Layers.Districts,sizeof(Districts.Levels));
        if (RecessSun.Equals(Ray,.0001f) && !FMemory::Memcmp(WindowRates,Layers.Rates,sizeof(WindowRates))) return;
        RecessSun=Ray;
        FMemory::Memcpy(WindowRates,Layers.Rates,sizeof(WindowRates));
        for (const auto Kind : {KoopLive::Surface::Wall,KoopLive::Surface::Glass,KoopLive::Surface::Shop})
            if (auto* Material=Materials.Find(int32(Kind)))
                if (auto* Mat=Material->Get()) ApplyWindows(Mat);
    }
    void UpdateSea()
    {
        auto* Terrain=Materials.Find(int32(KoopLive::Surface::Terrain));
        if (!Terrain || !Terrain->IsValid()) return;
        auto* Mat=Terrain->Get();
        const auto* Here=Loaded.Find(Centre);
        FLinearColor Cover=Here ? Here->CoverSeason : FLinearColor::Black;
        Cover.R=Here && !bBaseOnly && GroundCover.GetValueOnGameThread()>0 ? 1.f : 0.f;
        if (Mat!=SeaSurface.Get() || Cover!=LastCover)
        {
            Mat->SetVectorParameterValue(TEXT("CoverSeason"),Cover);
            LastCover=Cover;
        }
        if (Mat!=SeaSurface.Get() || Centre!=SeaOrigin)
        {
            if (Here && !bBaseOnly) Here->Sea.Apply(Mat);
            else KoopSea::FProfile{}.Apply(Mat);
            SeaOrigin=Centre;
        }
        SeaAir.B=CoastalDetail.GetValueOnGameThread()>0 ? 1.f : 0.f;
        if (Mat!=SeaSurface.Get() || !LastSeaAir.Equals(SeaAir,.001f))
        {
            Mat->SetVectorParameterValue(TEXT("SeaAir"),SeaAir);
            LastSeaAir=SeaAir;
        }
        SeaSurface=Mat;
    }

    void ApplyWeather(UMaterialInstanceDynamic* Mat) const
    {
        Mat->SetScalarParameterValue(TEXT("Night"),Night);
        Mat->SetScalarParameterValue(TEXT("Wetness"),Wet);
        Mat->SetScalarParameterValue(TEXT("SnowCover"),Snow);
        Mat->SetScalarParameterValue(TEXT("RainRate"),RainRate);
    }
    void Weather(float InNight, float InWet, float InSnow, float InRate)
    {
        if (FMath::IsNearlyEqual(Night,InNight) && FMath::IsNearlyEqual(Wet,InWet) &&
            FMath::IsNearlyEqual(Snow,InSnow) && FMath::IsNearlyEqual(RainRate,InRate)) return;
        const bool bNightChanged = !FMath::IsNearlyEqual(Night,InNight);
        if ((Night>0)!=(InNight>0)) StreetAt=0;
        Night = InNight;
        Wet = InWet;
        Snow = InSnow;
        RainRate = InRate;
        if (bNightChanged && SitePhase==3u) ApplySiteLights();
        if (bNightChanged)
            for (const auto& Pair:Loaded)
                for (const auto& Lamp:Pair.Value.LocalLamps) Lamp.Apply(Night);
        for (auto& Pair : Materials) if (Pair.Value.IsValid()) ApplyWeather(Pair.Value.Get());
        for (auto& Pair : Loaded)
            if (auto* Mat=Pair.Value.Signs.Material.Get()) ApplyWeather(Mat);
        for (auto& Pair : BankPalette) if (Pair.Value.IsValid()) ApplyWeather(Pair.Value.Get());
        for (int32 I = Lamps.Num()-1; I >= 0; --I)
            if (!Lamps[I].Material.IsValid()) Lamps.RemoveAtSwap(I);
            else if (bNightChanged) Lamps[I].Apply(Night);
    }
    KoopEdges::Around FineRing(FIntPoint Key) const
    {
        KoopEdges::Around Ring{};
        for (int32 J=-1;J<=1;++J) for (int32 I=-1;I<=1;++I)
        {
            const auto* Next=Loaded.Find(FIntPoint(Key.X+I,Key.Y+J));
            if (Next && Next->Ground.IsValid() && Next->Ground->Fine)
                Ring[(J+1)*3+I+1]=Next->Ground.Get();
        }
        return Ring;
    }
    bool DistantRelief(AKoopController* Owner,FIntPoint Key,double Speed) const
    {
        if (!Owner->GetPawn()) return false;
        const FVector Local=Owner->GetPawn()->GetActorLocation()-FrameOffset(Key,Centre);
        return KoopRelief::Distant(Local.Y*.01,-Local.X*.01,Speed,FMath::Max(1,Range.Radius)*1000.);
    }
    // Reserve at most one temporary group. Only replace a visible, bare
    // Vista with a bare District. Trees are still hidden at this point.
    bool PrepareRelief(AKoopController* Owner,double Now)
    {
        const int32 Mode=ReliefMode.GetValueOnGameThread();
        if (Mode<=0 || ReliefShift || Upload->Level!=KoopScenery::District || bInspect) return false;
        const auto Key=Upload->Key;
        const double Start=FPlatformTime::Seconds();
        const auto Skip=[&](const TCHAR* Reason)
        {
            if (Mode>1) UE_LOG(LogTemp,Display,TEXT("KOOP_RELIEF skip x=%d z=%d reason=%s readMs=%.3f prepareMs=%.3f"),
                Key.X,Key.Y,Reason,Upload->ReliefRead*1000.,(FPlatformTime::Seconds()-Start)*1000.);
            return false;
        };
        if (!Upload->ReliefSource || !Upload->Ground || Upload->Data.Num()!=1) return Skip(TEXT("surface"));
        if (!DistantRelief(Owner,Key,278.)) return Skip(TEXT("near"));
        const auto* Prior=Loaded.Find(Key);
        if (!Prior || Prior->Level!=KoopScenery::Vista) return Skip(TEXT("first"));
        auto Shift=MakeUnique<FReliefShift>();
        Shift->Key=Key;
        int64 Bytes=int64(Upload->ReliefSource->Bytes());
        int32 Sections=0;
        for (int32 K=0;K<9;++K)
        {
            auto& Part=Shift->Parts[K];
            Part.Key=FIntPoint(Key.X+K%3-1,Key.Y+K/3-1);
            const auto* Tile=Loaded.Find(Part.Key);
            if (!Tile || !Tile->Ground || !Tile->Mesh.IsValid()) return Skip(TEXT("missing"));
            if (Tile->Ground->Fine) continue;
            if (Tile->Level!=KoopScenery::Vista || !Tile->Props.IsEmpty() ||
                Tile->Mesh->GetNumSections()!=1) return Skip(TEXT("occupied"));
            const auto Before=FineRing(Part.Key);
            auto After=Before;
            After[8-K]=Upload->Ground.Get();
            if (!Part.Shape.Prepare(*Tile->Ground,Before,After,K==4?Upload->ReliefSource.Get():nullptr))
                return Skip(TEXT("edge"));
            if (!Part.Shape.Clear(false)) return Skip(TEXT("wet"));
            const auto& Shape=Part.Shape.At(0.);
            Part.Positions.SetNumUninitialized(int32(Shape.Points.size()));
            Bytes+=int64(Part.Shape.Bytes())+Part.Positions.GetAllocatedSize();
            ++Sections;
        }
        const float Peak=Shift->Parts[4].Shape.PeakCm();
        if (Peak<1200.f) return Skip(TEXT("small"));
        Shift->Started=Now;
        ReliefShift=MoveTemp(Shift);
        UE_LOG(LogTemp,Display,TEXT("KOOP_RELIEF begin x=%d z=%d deltaM=%.2f parts=%d bytes=%lld readMs=%.3f prepareMs=%.3f"),
            Key.X,Key.Y,double(Peak)*.01,Sections,Bytes,Upload->ReliefRead*1000.,(FPlatformTime::Seconds()-Start)*1000.);
        return true;
    }
    void StepRelief(double Now,bool First=false,const TCHAR* Finish=nullptr)
    {
        CSV_SCOPED_TIMING_STAT(KoopWorld,Relief);
        if (!ReliefShift) return;
        auto& Shift=*ReliefShift;
        const double Start=FPlatformTime::Seconds();
        const double Phase=Finish ? 1. : FMath::Clamp((Now-Shift.Started)/KoopRelief::Seconds,0.,1.);
        for (auto& Part:Shift.Parts)
        {
            if (Part.Positions.IsEmpty()) continue;
            auto* Tile=Loaded.Find(Part.Key);
            if (!Tile || !Tile->Mesh.IsValid()) continue;
            auto& Mesh=*Tile->Mesh.Get();
            const auto& Shape=Part.Shape.At(Phase);
            if (First && Part.Key!=Shift.Key)
            {
                // Only the surrounding coarse sections gain new topology.
                SetRelief(Mesh,Shape);
                Tile->bRefined=true;
                continue;
            }
            for (int32 I=0;I<Part.Positions.Num();++I)
            {
                const auto* P=Shape.Points[I].P;
                Part.Positions[I]=FVector(P[0],P[1],P[2]);
            }
            Mesh.UpdateMeshSection(0,Part.Positions,{},{},{},{});
        }
        if (Phase>=1.)
        {
            if (auto* Tile=Loaded.Find(Shift.Key))
                for (auto& Prop:Tile->Props) if (Prop.IsValid()) Prop->SetVisibility(!bInside && !bCutaway);
        }
        const double Ms=(FPlatformTime::Seconds()-Start)*1000.;
        ++Shift.Ticks;
        Shift.Total+=Ms;
        Shift.Peak=FMath::Max(Shift.Peak,Ms);
        if (ReliefMode.GetValueOnGameThread()>1)
            UE_LOG(LogTemp,Display,TEXT("KOOP_RELIEF frame x=%d z=%d phase=%.3f gameMs=%.3f"),
                Shift.Key.X,Shift.Key.Y,Phase,Ms);
        if (Phase>=1.)
        {
            UE_LOG(LogTemp,Display,TEXT("KOOP_RELIEF end x=%d z=%d reason=%s ticks=%d avgMs=%.3f peakMs=%.3f"),
                Shift.Key.X,Shift.Key.Y,Finish?Finish:TEXT("complete"),Shift.Ticks,Shift.Total/Shift.Ticks,Shift.Peak);
            ReliefShift.Reset();
            ScanAt=0.;
        }
    }
    void Relief(FIntPoint Key)
    {
        auto* Tile=Loaded.Find(Key);
        if (!Tile || !Tile->Ground.IsValid() || Tile->Ground->Fine || !Tile->Mesh.IsValid()) return;
        const auto Ring=FineRing(Key);
        const bool bAdjacent=std::any_of(Ring.begin(),Ring.end(),[](const auto* Source){ return Source!=nullptr; });
        // Always start at the original elevations. Unloading the last
        // detailed neighbour must also undo the previous join, exactly.
        if (!bAdjacent && !Tile->bRefined) return;
        KoopEdges::Surface Rebuilt;
        if (!Rebuilt.Build(*Tile->Ground,Ring)) return;
        SetRelief(*Tile->Mesh.Get(),Rebuilt);
        Tile->bRefined=bAdjacent;
    }
    void JoinNeighbours(FIntPoint Key)
    {
        CSV_SCOPED_TIMING_STAT(KoopWorld,Seams);
        if (!Range.Horizon) return;
        for (int32 J=-1;J<=1;++J) for (int32 I=-1;I<=1;++I)
            if (I || J) Relief(FIntPoint(Key.X+I,Key.Y+J));
    }
    void CancelUpload()
    {
        if (!TileUpload.Registration.Parts.empty())
        {
            CSV_CUSTOM_STAT(KoopWorld,StageCancelled,1,ECsvCustomStatOp::Accumulate);
        }
        if (TileUpload.Art) TileUpload.Art->CancelHandle();
        TileUpload.Prepared.Dispose(ETileExit::Cancelled);
        TileUpload={};
        RetireTile(Staging,ETileExit::Cancelled);
        Upload.Reset();
    }
    void PrefetchProps();
    void StageGroup(AKoopController* Owner,const FSiteInstances& Set,FVector Offset);
    void Animate(AKoopController* Owner, const KoopLayers::Frame& Layers);
    void Interior(AKoopController* Owner, const KoopLive::Packet& Packet,bool Isolated)
    {
        const auto& State = Packet.Room;
        if (State.Serial != RoomSerial || bCutaway!=Isolated)
        {
            ClearRoom();
            bInside = State.Serial != 0;
            bCutaway = Isolated;
            if (bInside || bCutaway) PoseWindow.Clear();
            if ((bInside || bCutaway) && !TileUpload.Registration.Parts.empty()) CancelUpload();
            if (Outer.Mesh.IsValid()) Outer.Mesh->SetVisibility(!bInside && !bCutaway);
            for (auto& Entry : Loaded)
            {
                Entry.Value.Signs.Show(!bInside && !bCutaway);
                if (Entry.Value.Mesh.IsValid()) Entry.Value.Mesh->SetVisibility(!bInside && !bCutaway,true);
                for (auto& Prop : Entry.Value.Props) if (Prop.IsValid()) Prop->SetVisibility(!bInside && !bCutaway);
            }
            if (!bInside) return;
            RoomSerial = State.Serial;
            const FString Path = FPaths::Combine(Folder,FString::Printf(TEXT("Room_%u"),RoomSerial));
            const auto Tile = Centre;
            Furniture = Async(EAsyncExecution::ThreadPool,[Path,Tile]() { return ReadRegion(Path,Tile); });
        }
        while (uint32(Bulbs.Num()) > State.Count)
        {
            auto Light = Bulbs.Pop();
            if (Light.IsValid()) Light->DestroyComponent();
        }
        for (uint32 I=0; I<State.Count; ++I)
        {
            if (uint32(Bulbs.Num()) <= I) Bulbs.AddDefaulted();
            auto* Light = Bulbs[I].Get();
            if (!Light)
            {
                Light = NewObject<UPointLightComponent>(Owner);
                Owner->AddInstanceComponent(Light);
                Light->SetMobility(EComponentMobility::Movable);
                Light->SetCastShadows(false);
                Light->SetIntensityUnits(ELightUnits::Candelas);
                Light->RegisterComponent();
                Bulbs[I] = Light;
            }
            const auto Source = Packet.Light(I);
            Light->SetWorldLocation(LivePoint(Source.At));
            Light->SetLightColor(FLinearColor(Source.Colour.X,Source.Colour.Y,Source.Colour.Z));
            Light->SetAttenuationRadius(Source.Radius);
            Light->SetIntensity(Source.Intensity);
        }
    }
    // Pool local lights across tile boundaries. Only the visual falloff is
    // distance dependent. The city's time and simulation keep running.
    void Streets(AKoopController* Owner, double Now)
    {
        CSV_SCOPED_TIMING_STAT(KoopWorld,Streets);
        if (!bInside && !bCutaway && Now < StreetAt) return;
        StreetAt = Now + .075;
        const double StreetRange = double(StreetDistance.GetValueOnGameThread()) * 100.;
        const APawn* Viewer = Owner->GetPawn();
        const int32 Shops=ShopLightCount.GetValueOnGameThread();
        if (Viewer && !bInside && !bCutaway && !bBaseOnly && Night>.24f && Shops>0)
        {
            const FVector Eye=Viewer->GetActorLocation(),Forward=Viewer->GetActorForwardVector();
            auto& Plan=ShopLights.Selection;
            Plan.Begin(float(Eye.X),float(Eye.Y),float(Eye.Z),float(Forward.X),float(Forward.Y),
                Night,WindowRates[3],Shops);
            for (const auto& Region:Loaded)
            {
                if (!Region.Value.ShopFronts) continue;
                const FVector Shift=FrameOffset(Region.Key,Centre);
                Plan.Gather(*Region.Value.ShopFronts,float(Shift.X),float(Shift.Y));
            }
            ShopLights.Draw(Owner,FMath::Clamp(ShopLightStrength.GetValueOnGameThread(),0.f,96.f));
        }
        else ShopLights.Hide();
        StreetPlan.Begin(Centre.X,Centre.Y,StreetRange);
        if (!bInside && !bCutaway && Night > 0 && StreetRange > 0. && FMath::IsFinite(StreetRange) && Viewer)
        {
            const FVector Eye = Viewer->GetActorLocation();
            const bool bSiteLights=!bBaseOnly && SiteLightMode.GetValueOnGameThread()>0;
            auto Offer=[&](const FStreetHead& Head,const FVector& Shift)
            {
                if (!bSiteLights && KoopStreet::IsSite(Head.Type)) return;
                const FVector Point = Head.Centre + Shift;
                StreetPlan.Offer({Point.X,Point.Y,Point.Z,Head.Type,Head.Gain,Head.Spread,Head.Yaw},FVector::DistSquared(Point,Eye));
            };
            for (const auto& Head : DynamicHeads) Offer(Head,FVector::ZeroVector);
            for (const auto& Region : Loaded)
            {
                const FVector Shift = FrameOffset(Region.Key,Centre);
                if (FMath::Abs(Shift.X-50000.-Eye.X)>50000.+StreetRange ||
                    FMath::Abs(Shift.Y+50000.-Eye.Y)>50000.+StreetRange) continue;
                for (const auto& Head : Region.Value.Streets) Offer(Head,Shift);
            }
        }
        StreetPlan.Present(bCinematic,Night,
          [&](int32 Slot,const KoopStreet::Emitter& Head,float Gain,bool bShadows,bool bFresh)
          {
            if (Slot==StreetPool.Num()) StreetPool.AddDefaulted();
            auto* Spot=StreetPool[Slot].Get();
            const bool bNew=!Spot;
            if (bNew)
            {
                Spot=NewObject<USpotLightComponent>(Owner);
                Owner->AddInstanceComponent(Spot);
                Spot->SetMobility(EComponentMobility::Movable);
                Spot->SetIntensityUnits(ELightUnits::Candelas);
                StreetPool[Slot]=Spot;
            }
            const auto Beam=KoopStreet::Beam(Head.Type,Head.Spread);
            if (bNew || bFresh)
            {
                Spot->SetWorldRotation(FRotator(-90.f+KoopStreet::Tilt(Head.Type),Head.Yaw,0.f));
                Spot->SetInnerConeAngle(Beam.Inner);
                Spot->SetOuterConeAngle(Beam.Outer);
                Spot->SetSourceRadius(Beam.Aperture);
                Spot->SetSoftSourceRadius(Beam.Aperture*.55f);
                Spot->SetLightColor(FLinearColor(1.f,Beam.Green,Beam.Blue));
                Spot->SetAttenuationRadius(Beam.Radius);
                Spot->SetVolumetricScatteringIntensity(.38f);
            }
            Spot->SetCastShadows(bShadows);
            Spot->SetWorldLocation(FVector(Head.North,Head.East,Head.Up));
            Spot->SetIntensity(Beam.Candela*Gain);
            Spot->SetVisibility(true);
            if (bNew) Spot->RegisterComponent();
          },
          [&](int32 Slot)
          {
            if (StreetPool[Slot].IsValid()) StreetPool[Slot]->SetVisibility(false);
          });
    }
    void ApplyWind(UMaterialInstanceDynamic* Mat) const
    {
        Mat->SetScalarParameterValue(TEXT("TreeNorth"),AppliedWind.North);
        Mat->SetScalarParameterValue(TEXT("TreeEast"),AppliedWind.East);
        Mat->SetScalarParameterValue(TEXT("TreeLens"),WindLens);
    }
    void Trees(AKoopController* Owner)
    {
        CSV_SCOPED_TIMING_STAT(KoopWorld,Trees);
        if (bBaseOnly || bCutaway || bInside || !Owner->GetPawn()) return;
        const auto Eye=Owner->GetPawn()->GetActorLocation();
        const double Focal=FKoopForest::Lens(Owner);
        const auto Current=ForestWind.GetValueOnGameThread()>0 ? SampledWind : KoopTreeWind::Bend{};
        if (AppliedWind.North!=Current.North || AppliedWind.East!=Current.East || WindLens!=float(Focal))
        {
            AppliedWind=Current;
            WindLens=float(Focal);
            for (auto& Pair:TreePalette) if (auto* Mat=Pair.Value.Get()) ApplyWind(Mat);
        }
        struct FVisible { FKoopForest* Stand; FVector Local; };
        TArray<FVisible,TInlineAllocator<96>> Work;
        for (auto& Pair:Loaded)
            for (auto& Stand:Pair.Value.Forests)
                Work.Add(FVisible{&Stand,Eye-FrameOffset(Pair.Key,Centre)});
        int32 Tests=36000,Changes=112;
        for (int32 Step=0;Step<Work.Num();++Step)
        {
            const int32 I=(StartForest+Step)%Work.Num();
            Work[I].Stand->Update(Work[I].Local,Focal,Tests,Changes);
            if (!Tests || !Changes) { StartForest=(I+1)%Work.Num(); break; }
        }
    }
    void Lettering(AKoopController* Owner,double Now)
    {
        CSV_SCOPED_TIMING_STAT(KoopWorld,Signs);
        if (bBaseOnly || bCutaway || bInside || Now<SignAt || !Owner->GetPawn()) return;
        const double Radius=FMath::Clamp(double(SignDistance.GetValueOnGameThread()),0.,450.)*100.;
        const FVector Eye=Owner->GetPawn()->GetActorLocation();
        int32 Budget=3;
        SignAt=Now+.18;
        for (auto& Pair:Loaded)
        {
            auto& Signs=Pair.Value.Signs;
            if (Signs.File.IsEmpty()) continue;
            Signs.Update(Owner,Pair.Key,FrameOffset(Pair.Key,Centre),Eye,Radius,Budget,
                [this](UMaterialInstanceDynamic* Mat){ApplyWeather(Mat);});
            if (Signs.bWaiting) SignAt=0.;
        }
    }
    void OuterRelief(AKoopController* Owner,double Now)
    {
        CSV_SCOPED_TIMING_STAT(KoopWorld,Horizon);
        if (bInspect || Range.Horizon<4 || (Outer.Mesh.IsValid() && Outer.Key==Centre)) return;
        if (!Outer.Reading.IsValid())
        {
            if (Now<Outer.Next) return;
            Outer.Next=Now+.25;
            Outer.Reading=Async(EAsyncExecution::ThreadPool,[Root=Folder,Key=Centre]() -> FIncoming
            {
                const auto Base=FPaths::Combine(Root,TEXT("Horizon"),FString::Printf(TEXT("%d_%d"),Key.X,Key.Y));
                const int64 Bytes=IFileManager::Get().FileSize(*(Base+TEXT(".kwr")));
                if (Bytes<40 || Bytes>16*1024*1024) return {};
                auto Data=ReadRegion(Base,Key);
                if (!Data || Data->Data.Num()!=1 || Data->Data[0].Key!=KoopLive::Surface::Terrain ||
                    !Data->Props.IsEmpty()) return {};
                return Data;
            });
            return;
        }
        if (!Outer.Reading.IsReady()) return;
        const auto Data=Outer.Reading.Get();
        Outer.Reading=TFuture<FIncoming>();
        if (!Data || Data->Key!=Centre) return;
        const double Start=FPlatformTime::Seconds();
        auto* Mesh=NewObject<UProceduralMeshComponent>(Owner);
        Owner->AddInstanceComponent(Mesh);
        Mesh->SetMobility(EComponentMobility::Movable);
        Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Mesh->SetCanEverAffectNavigation(false);
        Mesh->SetCastShadow(false);
        Mesh->SetMaterial(0,Surface(Owner,KoopLive::Surface::Terrain));
        const auto& Section=Data->Data[0].Value;
        Mesh->SetProcMeshSection(0,Section);
        Mesh->RegisterComponent();
        Outer.Release();
        Outer.Mesh=Mesh;
        Outer.Key=Centre;
        UE_LOG(LogTemp,Display,TEXT("KOOP_HORIZON x=%d z=%d triangles=%d readMs=%.3f stageMs=%.3f"),
            Centre.X,Centre.Y,Section.ProcIndexBuffer.Num()/3,Data->ReadSeconds*1000.,
            (FPlatformTime::Seconds()-Start)*1000.);
    }
    void Stream(AKoopController* Owner, double Now)
    {
        CSV_SCOPED_TIMING_STAT(KoopWorld,Stream);
        const double Until = FPlatformTime::Seconds() + .002;
        if (ReliefShift)
        {
            const bool bStop=bCutaway || bInside || ReliefMode.GetValueOnGameThread()<=0 ||
                !DistantRelief(Owner,ReliefShift->Key,0.);
            StepRelief(Now,false,bStop?TEXT("guard"):nullptr);
        }
        if (bCutaway) return;
        if (bInside)
        {
            if (!Furniture.IsValid() || !Furniture.IsReady()) return;
            const auto Data = Furniture.Get();
            Furniture = TFuture<FIncoming>();
            if (!Data || Data->Key != Centre || Data->Data.Num() != 1 ||
                Data->Data[0].Key != KoopLive::Surface::Model)
            {
                UE_LOG(LogTemp,Warning,TEXT("KOOP_LINK discarded invalid room"));
                return;
            }
            auto* Mesh = NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Mesh);
            Mesh->SetMobility(EComponentMobility::Movable);
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->SetCanEverAffectNavigation(false);
            Mesh->SetMaterial(0,Surface(Owner,KoopLive::Surface::Model));
            Mesh->SetProcMeshSection(0,Data->Data[0].Value);
            Mesh->RegisterComponent();
            Room = Mesh;
            return;
        }
        if (Reading.IsValid() && Reading.IsReady())
        {
            BatchReady = Reading.Get();
            Reading = TFuture<FSceneryBatch>();
            NextRegion = 0;
            if (BatchReady.IsEmpty()) ScanAt = Now + .12;
        }
        while (Upload.IsValid() || NextRegion<BatchReady.Num())
        {
            if (!Upload.IsValid()) Upload=MoveTemp(BatchReady[NextRegion++]);
            const auto Key=Upload->Key;
            const auto* Previous=Loaded.Find(Key);
            if (!Range.Offer(Centre.X,Centre.Y,Key.X,Key.Y,Upload->Level,
                             Previous ? Previous->Level : KoopScenery::Empty))
            {
                CancelUpload();
                continue;
            }
            if (ReliefShift && ReliefShift->Touches(Key))
            {
                // Never hold a street or a near arrival for a background
                // transition. A distant conflicting district is rediscovered
                // from the same files after the common perimeter is fixed.
                if (Upload->Level==KoopScenery::District && DistantRelief(Owner,Key,278.))
                {
                    CancelUpload();
                    continue;
                }
                StepRelief(Now,false,TEXT("priority"));
            }
            // Pending components and hidden instance groups leave the old
            // tile visible throughout preparation, even on a room exit.
            const double TickStart=FPlatformTime::Seconds();
            auto& Registration=TileUpload.Registration;
            const bool bStarted=!Registration.Parts.empty();
            if (bStarted && !Staging.IsValid())
            {
                CancelUpload();
                continue;
            }
            if (!Staging.IsValid())
            {
                TileUpload.Started=TickStart;
                // The tile writer selects a palette using the original game
                // clock and regional seasons. Old packs retain their own tree.
                if (!bBaseOnly && !Upload->Canopy.IsEmpty())
                    for (auto& Set:Upload->Props)
                    {
                        if (!Set.bTree || Set.Asset==TreeIDs[0]) continue;
                        const FString KeyForSeason=Set.Asset+Upload->Canopy;
                        if (Catalog.Contains(KeyForSeason)) Set.Asset=KeyForSeason;
                    }
                if (bCinematic) PrefetchProps();
                if (Upload->Level==KoopScenery::Streets)
                {
                    TileUpload.Mode=FMath::Clamp(GeometryGroups.GetValueOnGameThread(),0,2);
                    TileUpload.WideMode=FMath::Clamp(SplitWideShadows.GetValueOnGameThread(),0,2);
                }
                auto* Mesh=NewObject<UProceduralMeshComponent>(Owner);
                Owner->AddInstanceComponent(Mesh);
                Mesh->SetMobility(EComponentMobility::Movable);
                Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
                Mesh->SetCanEverAffectNavigation(false);
                if (Upload->Level==KoopScenery::Vista) Mesh->SetCastShadow(false);
                Staging=Mesh;
            }
            const FVector Offset=FrameOffset(Key,Centre);
            const bool bReady=TileUpload.PropsReady();
            const bool bComplete=TileUpload.Cursor.Advance(Upload->Data.Num(),Upload->Props.Num(),bReady,
              [&](int32 Section)
              {
                CSV_SCOPED_TIMING_STAT(KoopWorld,Geometry);
                auto& Pair=Upload->Data[Section];
                const bool bModel=Pair.Key==KoopLive::Surface::Model;
                const double Finish=bModel && !Pair.Value.ProcVertexBuffer.IsEmpty() ?
                    Pair.Value.ProcVertexBuffer[0].UV1.X : 0.;
                const bool bSite=Finish>=32. && Finish<64.;
                if (bSite && (bBaseOnly || RegionalArt.GetValueOnGameThread()<=0)) return;
                auto* Target=Staging.Get();
                const bool bWire=Finish==61.;
                if ((TileUpload.Mode && Section>0) || bWire)
                {
                    const auto& Bounds=Pair.Value.SectionLocalBox;
                    const FVector Span=Bounds.GetSize(), Mid=Bounds.GetCenter();
                    const bool bOuter=FMath::Max(Span.X,Span.Y)>155000.;
                    const bool bWater=Pair.Key==KoopLive::Surface::Water;
                    const bool bLand=Pair.Key==KoopLive::Surface::Terrain;
                    const double Size=bWater || bLand ? 100000. : 50000.;
                    FIntVector Bin(FMath::FloorToInt(Mid.X/Size),FMath::FloorToInt(Mid.Y/Size),
                        (bLand?1:bWater?2:bWire?3:0)+(bOuter?4:0));
                    if (const auto* Cell=Upload->Blocks.Find(Section)) Bin=*Cell;
                    // The procedural mesh shares a single shadow bound across
                    // its sections. Keep spans over 1.5 street cells apart
                    // from local facades, without splitting their triangles.
                    // Bins 1 to 7 and the explicit block grid (8) stay intact.
                    else if (TileUpload.WideMode && Bin.Z==0 && (bModel || TileUpload.WideMode==2) &&
                             FMath::Max(Span.X,Span.Y)>75000.)
                        Bin.Z=9;
                    auto& Parts=TileUpload.Prepared.Neighbourhoods;
                    if (const int32* Found=TileUpload.Groups.Find(Bin)) Target=Parts[*Found].Get();
                    else
                    {
                        Target=NewObject<UProceduralMeshComponent>(Owner);
                        Owner->AddInstanceComponent(Target);
                        Target->SetMobility(EComponentMobility::Movable);
                        Target->SetCollisionEnabled(ECollisionEnabled::NoCollision);
                        Target->SetCanEverAffectNavigation(false);
                        Target->SetupAttachment(Staging.Get());
                        if (bWire || (TileUpload.Mode>=2 && (bWater || bOuter))) Target->SetCastShadow(false);
                        if (bWire) Target->SetBoundsScale(1.05f);
                        TileUpload.Groups.Add(Bin,Parts.Add(Target));
                    }
                }
                const int32 Local=Target->GetNumSections();
                auto* Rail=Upload->RailSight.Find(Section);
                auto* FinishMaterial=Surface(Owner,Pair.Key,Rail ? 60 : bSite ? int32(Finish) : 0);
                if (Rail)
                {
                    Rail->Component=Target;
                    Rail->Section=Local;
                    FLinearColor Default;
                    if (FinishMaterial && FinishMaterial->GetVectorParameterValue(TEXT("RailFocus"),Default))
                    {
                        RailMask=FinishMaterial;
                        auto& List=Finish==60. ? TileUpload.Prepared.RailNet : TileUpload.Prepared.RailSolid;
                        List.Add(MoveTemp(*Rail));
                    }
                    else if (Finish==59.)
                    {
                        // A previous material bake has no lens parameters.
                        // Preserve its opaque finish and its original boom.
                        FinishMaterial=Surface(Owner,Pair.Key,59);
                        TileUpload.Prepared.Sight.Add(MoveTemp(*Rail));
                    }
                }
                Target->SetMaterial(Local,FinishMaterial);
                if (auto* Sight=Upload->Sight.Find(Section))
                {
                    Sight->Component=Target;
                    Sight->Section=Local;
                    TileUpload.Prepared.Sight.Add(MoveTemp(*Sight));
                }
                if (!bBaseOnly && bModel && !bSite) Districts.Track(Target,Local,Pair.Value);
                // Pre-registration only. SetProcMeshSection computes the
                // component bounds from SectionLocalBox. There is no
                // collision or render proxy to update until registration.
                if (!Target->IsRegistered() && !Pair.Value.bEnableCollision &&
                    TransferGeometry.GetValueOnGameThread()>0)
                {
                    FProcMeshSection Header;
                    Header.bEnableCollision=false;
                    Header.bSectionVisible=Pair.Value.bSectionVisible;
                    Header.SectionLocalBox=Pair.Value.SectionLocalBox;
                    Target->SetProcMeshSection(Local,Header);
                    auto* Destination=Target->GetProcMeshSection(Local);
                    check(Destination);
                    *Destination=MoveTemp(Pair.Value);
                }
                else Target->SetProcMeshSection(Local,Pair.Value);
                Pair.Value=FProcMeshSection{};
              },
              [&](int32 Index){ StageGroup(Owner,Upload->Props[Index],Offset); },
              [&](){ return FPlatformTime::Seconds()>=Until; });
            ++TileUpload.Ticks;
            bool bStaged=false;
            const double Budget=StageBudget.GetValueOnGameThread();
            const int32 Components=TileUpload.Prepared.Neighbourhoods.Num()+1;
            if (bComplete && (bStarted || (!bStageBlocked &&
                KoopScenery::Registration::Eligible(Budget,Upload->Level,
                    Previous ? Previous->Level : KoopScenery::Empty,Key==Centre,bInspect,Components) &&
                Previous && Previous->Mesh.IsValid() && Previous->Mesh->IsRegistered() &&
                Previous->Mesh->GetSceneProxy() && Previous->Mesh->IsMeshSectionVisible(0) &&
                Upload->Ground.IsValid() && Upload->Ground->Fine && Staging->IsMeshSectionVisible(0))))
            {
                // UploadCursor has finished writing all sections and props.
                // Never expose an isolated group or alter its world transform.
                const auto Lookup=[&](int32 Index)
                {
                    return Index ? TileUpload.Prepared.Neighbourhoods[Index-1].Get() : Staging.Get();
                };
                auto Result=KoopScenery::Registration::Result::Failed;
                {
                    CSV_SCOPED_TIMING_STAT(KoopWorld,StageRegister);
                    if (!bStarted) Staging->SetWorldLocation(Offset);
                    [[maybe_unused]] const int32 Before=int32(Registration.Parts.size());
                    Result=Registration.Advance(Components,Budget,Until,Lookup,[](){return FPlatformTime::Seconds();});
                    CSV_CUSTOM_STAT(KoopWorld,StageComponents,int32(Registration.Parts.size())-Before,ECsvCustomStatOp::Accumulate);
                }
                if (Result==KoopScenery::Registration::Result::Failed)
                {
                    // Keep the previous tile and retry through the ordinary
                    // loader. Do not repeat a failed experiment this session.
                    bStageBlocked=true;
                    CSV_CUSTOM_STAT(KoopWorld,StageFailed,1,ECsvCustomStatOp::Accumulate);
                    UE_LOG(LogTemp,Warning,TEXT("KOOP_TILE retaining previous tile at %d %d, reverting to direct registration"),Key.X,Key.Y);
                    CancelUpload();
                    return;
                }
                if (Result==KoopScenery::Registration::Result::Pending)
                {
                    CSV_CUSTOM_STAT(KoopWorld,StageDeferrals,1,ECsvCustomStatOp::Accumulate);
                    TileUpload.MaxSlice=FMath::Max(TileUpload.MaxSlice,FPlatformTime::Seconds()-TickStart);
                    return;
                }
                // No yield from here to retirement of the previous tile and
                // the normal handoff of all prop, sight, lamp and edge data.
                CSV_SCOPED_TIMING_STAT(KoopWorld,StageReveal);
                Registration.Reveal(Lookup);
                CSV_CUSTOM_STAT(KoopWorld,StageReveals,1,ECsvCustomStatOp::Accumulate);
                bStaged=true;
            }
            if (!bComplete)
            {
                TileUpload.MaxSlice=FMath::Max(TileUpload.MaxSlice,FPlatformTime::Seconds()-TickStart);
                return;
            }
            const bool bTransition=PrepareRelief(Owner,Now);
            CSV_SCOPED_TIMING_STAT(KoopWorld,Register);
            bool bRemovedEdge=false;
            if (auto* PreviousEntry=Loaded.Find(Key))
            {
                if (PreviousEntry->Shelter && !Upload->Shelter) ++Exposure.Generation;
                bRemovedEdge=PreviousEntry->Ground.IsValid() && PreviousEntry->Ground->Fine;
                PreviousEntry->Dispose(ETileExit::Replaced);
            }
            FLoadedRegion& Entry=Loaded.Add(Key,MoveTemp(TileUpload.Prepared));
            Entry.Sea=Upload->Sea;
            Entry.SeaLights=MoveTemp(Upload->SeaLights);
            Entry.WindFarms=MoveTemp(Upload->WindFarms);
            Entry.Turf=MoveTemp(Upload->Turf);
            Entry.Shelter=MoveTemp(Upload->Shelter);
            if (Entry.Shelter) ++Exposure.Generation;
            Entry.CoverSeason.G=Upload->Canopy==TEXT("-autumn1") ? 1.f/3.f :
                Upload->Canopy==TEXT("-autumn2") ? 2.f/3.f : Upload->Canopy==TEXT("-autumn3") ? 1.f : 0.f;
            Entry.CoverSeason.B=Upload->Canopy==TEXT("-bare") ? 1.f : 0.f;
            if (Key==Centre) SeaSurface.Reset();
            Entry.Level=Upload->Level;
            Entry.Mesh=Staging;
            for (auto& Patch:Entry.Lawn) if (Patch.IsValid()) Patch->SetHiddenInGame(bHideLawn);
            if (!bBaseOnly) Entry.Signs.File=MoveTemp(Upload->Signs);
            SignAt=0.;
            Entry.Streets=MoveTemp(Upload->Streets);
            if (!bBaseOnly && Entry.Level==KoopScenery::Streets)
                Entry.ShopFronts=MoveTemp(Upload->ShopFronts);
            StreetAt=0;
            Entry.Ground=Upload->Ground;
            if (Entry.Ground.IsValid() && !Entry.Ground->Fine) Relief(Key);
            if (bTransition) StepRelief(Now,true);
            if (!bStaged)
            {
                Staging->SetWorldLocation(Offset);
                Staging->RegisterComponent();
                for (auto& Part : Entry.Neighbourhoods) if (Part.IsValid()) Part->RegisterComponent();
            }
            Staging.Reset();
            for (const auto& Light : Entry.SiteLights) Light.Apply(SitePhase,Night);
            for (const auto& Lamp : Entry.LocalLamps) Lamp.Apply(Night);
            if (!bTransition)
            {
                for (auto& Prop : Entry.Props) if (Prop.IsValid()) Prop->SetVisibility(true);
                if (bRemovedEdge || (Entry.Ground.IsValid() && Entry.Ground->Fine)) JoinNeighbours(Key);
            }
            if (bCinematic && Entry.Level==KoopScenery::Streets)
            {
                const double End=FPlatformTime::Seconds();
                UE_LOG(LogTemp,Display,TEXT("KOOP_TILE readMs=%.3f stageMs=%.3f peakMs=%.3f ticks=%d groups=%d geometry=%d"),
                    Upload->ReadSeconds*1000.,(End-TileUpload.Started)*1000.,
                    FMath::Max(TileUpload.MaxSlice,End-TickStart)*1000.,TileUpload.Ticks,Upload->Props.Num(),
                    Entry.Neighbourhoods.Num()+1);
            }
            TileUpload={};
            Upload.Reset();
            if (FPlatformTime::Seconds()>=Until) return;
        }
        if (FPlatformTime::Seconds()<Until) OuterRelief(Owner,Now);
        if (Reading.IsValid() || Now<ScanAt) return;
        BatchReady.Reset();
        NextRegion=0;
        TMap<FIntPoint,int32> Resident;
        Resident.Reserve(Loaded.Num());
        for (const auto& Pair : Loaded)
        {
            const bool bDefer=ReliefShift && Pair.Value.Level==KoopScenery::Vista &&
                ReliefShift->Touches(Pair.Key) && Range.Wants(Centre.X,Centre.Y,Pair.Key.X,Pair.Key.Y,KoopScenery::District) &&
                DistantRelief(Owner,Pair.Key,278.);
            Resident.Add(Pair.Key,bDefer?int32(KoopScenery::District):Pair.Value.Level);
        }
        const bool bShelter=bCinematic && !bBaseOnly && SkyOcclusion.GetValueOnGameThread()>0.f;
        Reading=Async(EAsyncExecution::ThreadPool,
            [Root=Folder,Origin=Centre,Limits=Range,Current=MoveTemp(Resident),bShelter]()
            {
                return FindRegions(Root,Origin,Limits,Current,bShelter);
            });
    }
};

namespace KoopLiveInternal
{
using FInstanceList = TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>>;
// Resolve model IDs through the local editor bake only. No path originates
// in a frame or placement. Reject an incomplete tier as a single unit.
FInstanceList LiveBatches(AKoopController* Owner, FKoopLiveView& View, const FJsonLink& Group,
                          const FVector& Offset, TArray<FPartMotion>* Moving = nullptr, bool bOnlyArt=false,
                          const KoopLandmark::Schedule* Clock=nullptr,TArray<FSiteLight>* SiteLights=nullptr,
                          bool bStage=false,KoopEntry::Mount* EntryLamp=nullptr)
{
    FInstanceList Result;
    if (!Group) return Result;
    const FString Id=Group->GetStringField(TEXT("id"));
    for (const auto& Value : Group->GetArrayField(TEXT("variants")))
    {
        const auto Variant = Value->AsObject();
        if (View.bBaseOnly && Variant->GetStringField(TEXT("tier")) != TEXT("base")) continue;
        if (bOnlyArt && Variant->GetStringField(TEXT("tier"))==TEXT("base")) continue;
        TArray<UStaticMesh*> Meshes;
        if (Variant->HasField(TEXT("package")))
        {
            const FString Package = Variant->GetStringField(TEXT("package"));
            if (!Package.StartsWith(TEXT("/Game/KOOP/Art/"))) continue;
            auto* Mesh = LoadObject<UStaticMesh>(nullptr,*(Package + TEXT(".") + FPaths::GetCleanFilename(Package)));
            FVector Low, High;
            if (!Mesh || !JsonVector(Variant,TEXT("min"),Low) || !JsonVector(Variant,TEXT("max"),High) ||
                !Mesh->GetBoundingBox().Min.Equals(Low,.2) || !Mesh->GetBoundingBox().Max.Equals(High,.2)) continue;
            Meshes.Add(Mesh);
        }
        else
        {
            const auto& Parts = Variant->GetArrayField(TEXT("parts"));
            for (const auto& Part : Parts)
            {
                auto* Mesh = KoopSurfaces::LoadPart(*Part->AsObject());
                if (!Mesh) break;
                Meshes.Add(Mesh);
            }
            if (Meshes.IsEmpty() || Meshes.Num() != Parts.Num()) continue;
        }
        const auto& Parts = Variant->GetArrayField(TEXT("parts"));
        for (int32 I = 0; I < Meshes.Num(); ++I)
        {
            UStaticMesh* Mesh = Meshes[I];
            const bool bGrass=Id==TEXT("nature/lawn") || Id==TEXT("nature/hill-grass");
            UInstancedStaticMeshComponent* Batch=bGrass ?
                NewObject<UHierarchicalInstancedStaticMeshComponent>(Owner) : NewObject<UInstancedStaticMeshComponent>(Owner);
            Owner->AddInstanceComponent(Batch);
            if (bGrass)
            {
                Batch->SetCastShadow(false);
                Batch->SetVisibleInRayTracing(false);
            }
            Batch->SetMobility(EComponentMobility::Movable);
            Batch->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Batch->SetCanEverAffectNavigation(false);
            Batch->SetStaticMesh(Mesh);
            FPartMotion Motion;
            if (Parts.IsValidIndex(I) && Mesh->GetMaterial(0))
            {
                const auto Part = Parts[I]->AsObject();
                auto* Shared=Id.StartsWith(TEXT("nature/")) ? &View.BankPalette.FindOrAdd(Id) : nullptr;
                const bool bWindTree=Id.StartsWith(TEXT("models/tree-")) && KoopSurfaces::IsWindTree(*Part);
                if (bWindTree)
                {
                    // Like the browser's shadow material, hold the shadow
                    // still. Instance moves and retirements still invalidate.
                    Batch->ShadowCacheInvalidationBehavior=EShadowCacheInvalidationBehavior::Rigid;
                    Batch->SetNumCustomDataFloats(2);
                    Shared=&View.TreePalette.FindOrAdd(Part->GetStringField(TEXT("surfaceKey")));
                }
                UMaterialInterface* Original=Mesh->GetMaterial(0);
                if (Moving && !View.bBaseOnly && View.Passers.Material.IsValid() &&
                    Id.StartsWith(TEXT("crowd/")) && Group->GetArrayField(TEXT("variants")).Num()==1 &&
                    Variant->GetStringField(TEXT("tier"))==TEXT("base") && !Part->HasField(TEXT("maps")) &&
                    View.Passers.Matches(*Variant,*Part,Id,View.Crowd))
                {
                    Motion.bPasser=true;
                    Batch->SetNumCustomDataFloats(KoopPassers::Stride);
                }
                FString NodeName;
                if (Moving && !View.bBaseOnly && View.PaintMaterial.IsValid() && Id.StartsWith(TEXT("traffic/")) &&
                    Part->TryGetStringField(TEXT("sourceNode"),NodeName) && NodeName==TEXT("Paint") &&
                    !Part->HasField(TEXT("maps")) && !Part->HasField(TEXT("wheel")) &&
                    !Part->HasField(TEXT("vehicleLamp")) && !Part->HasField(TEXT("alpha")))
                {
                    Original=View.PaintMaterial.Get();
                    Motion.bTrafficTint=true;
                    Batch->SetNumCustomDataFloats(3);
                }
                auto* Mat = Motion.bPasser ? View.Passers.Material.Get() : Shared && Shared->IsValid() ? Shared->Get() :
                    UMaterialInstanceDynamic::Create(Original,Owner);
                if (Shared)
                {
                    *Shared=Mat;
                    if (bWindTree) View.ApplyWind(Mat);
                    else View.ApplyWeather(Mat);
                }
                if (Moving && Part->HasField(TEXT("wheel")))
                {
                    const auto Wheel = Part->GetObjectField(TEXT("wheel"));
                    if (JsonVector(Wheel,TEXT("pivot"),Motion.Pivot))
                    {
                        Motion.bSteer = Wheel->GetBoolField(TEXT("steer"));
                        Motion.bSpin = Wheel->GetBoolField(TEXT("spin"));
                    }
                }
                if (Moving && Part->HasField(TEXT("flight")))
                {
                    const auto Hinge = Part->GetObjectField(TEXT("flight"));
                    if (JsonVector(Hinge,TEXT("pivot"),Motion.Pivot))
                    {
                        const FString Kind = Hinge->GetStringField(TEXT("kind"));
                        Motion.bShoulder = Kind == TEXT("shoulder");
                        Motion.bHip = Kind == TEXT("hip");
                        Motion.bJet = Kind == TEXT("jet");
                    }
                }
                if (Moving && Part->HasField(TEXT("vehicleLamp")))
                {
                    Motion.Light = Mat;
                    Motion.bTail = Part->GetStringField(TEXT("vehicleLamp")) == TEXT("tail");
                }
                else if (Moving && Id.StartsWith(TEXT("traffic/")))
                {
                    FString PartName;
                    if (Part->TryGetStringField(TEXT("sourceNode"),PartName) &&
                        (PartName==TEXT("Head") || PartName==TEXT("Tail")))
                    {
                        Motion.bTrafficLens=true;
                        Batch->SetNumCustomDataFloats(1);
                    }
                }
                Mat->SetScalarParameterValue(TEXT("SurfaceRoughness"),Part->GetNumberField(TEXT("roughness")));
                Mat->SetScalarParameterValue(TEXT("SurfaceMetal"),Part->GetNumberField(TEXT("metal")));
                Mat->SetScalarParameterValue(TEXT("SurfaceSpecular"),Part->GetNumberField(TEXT("specular")));
                if (Part->HasField(TEXT("maps")))
                {
                    Mat->SetScalarParameterValue(TEXT("NormalScale"),Part->GetNumberField(TEXT("normalScale")));
                    Mat->SetScalarParameterValue(TEXT("Occlusion"),Part->GetNumberField(TEXT("occlusion")));
                }
                FVector Glow;
                const bool bEmission=JsonVector(Part,TEXT("emission"),Glow);
                FSiteLight Site;
                if (bEmission && Clock && Clock->Enabled && SiteLights && BindSiteLight(Part,*Clock,Glow,Site.Light))
                {
                    Site.Material=Mat;
                    FString Mode;
                    if (Part->TryGetStringField(TEXT("vertexLight"),Mode))
                    {
                        Site.bNightOnly=Mode==TEXT("night");
                        Site.bVertexLight=Site.bNightOnly || Mode==TEXT("always");
                    }
                    Site.Apply(View.SitePhase,View.Night);
                    SiteLights->Add(Site);
                }
                else if (bEmission && !Glow.IsNearlyZero())
                {
                    Mat->SetScalarParameterValue(TEXT("LensR"),Glow.X);
                    Mat->SetScalarParameterValue(TEXT("LensG"),Glow.Y);
                    Mat->SetScalarParameterValue(TEXT("LensB"),Glow.Z);
                    const bool bSelfLit = Part->HasField(TEXT("powered")) && Part->GetBoolField(TEXT("powered"));
                    Mat->SetScalarParameterValue(TEXT("Night"),bSelfLit ? 1.f : View.Night);
                    if (!bSelfLit && bOnlyArt)
                    {
                        Motion.ServiceLight=Mat;
                        Motion.Lens={float(Glow.X),float(Glow.Y),float(Glow.Z)};
                        Mat->SetScalarParameterValue(TEXT("Night"),1.f);
                    }
                    else if (!bSelfLit)
                    {
                        // Streamed lenses retire with their owning mesh group,
                        // even if the time of day never changes during travel.
                        auto& Collection=bStage ? View.TileUpload.Prepared.LocalLamps : View.Lamps;
                        auto& Lamp=Collection.AddDefaulted_GetRef();
                        Lamp.Material=Mat;
                        FString Node;
                        if (Part->TryGetStringField(TEXT("sourceNode"),Node))
                        {
                            using KoopStreet::Fitting;
                            auto Illuminate=[&](Fitting Type)
                            {
                                Lamp.Emitter=Glow*double(KoopStreet::Beam(Type).Radiance);
                                Mat->SetScalarParameterValue(TEXT("Night"),1.f);
                                Lamp.Apply(View.Night);
                            };
                            if (Node==TEXT("led"))
                            {
                                if (Id==TEXT("fixtures/street-led")) Illuminate(Fitting::Mast);
                                else if (Id==TEXT("fixtures/alley-led")) Illuminate(Fitting::Utility);
                                else if (Id==TEXT("fixtures/campus-led")) Illuminate(Fitting::Campus);
                            }
                            else if (Node==TEXT("canopy-strip") && Id==TEXT("fixtures/bus-canopy"))
                                Illuminate(Fitting::Canopy);
                            else if (EntryLamp && Variant->GetStringField(TEXT("tier"))!=TEXT("base"))
                            {
                                const FBox Bounds=Mesh->GetBoundingBox();
                                EntryLamp->Observe(Id==TEXT("models/villa-stair-entry") ?
                                    Fitting::VillaEntry : Fitting::PathMarker,
                                    {Bounds.Min.X,Bounds.Min.Y,Bounds.Min.Z},
                                    {Bounds.Max.X,Bounds.Max.Y,Bounds.Max.Z},{Glow.X,Glow.Y,Glow.Z});
                            }
                        }
                    }
                }
                Batch->SetMaterial(0,Mat);
            }
            Batch->SetWorldLocation(Offset);
            if (bStage) Batch->SetVisibility(false);
            Batch->RegisterComponent();
            Result.Add(Batch);
            if (Moving) Moving->Add(Motion);
        }
        break;
    }
    return Result;
}
}

void FKoopLiveView::Fixtures(AKoopController* Owner,const KoopStreet::Batch& Layout)
{
    // Copy the stamp. The frame's bytes only live through this update.
    const int32 Size=Layout.Count ? int32(sizeof(KoopStreet::Mount)+Layout.Count*sizeof(KoopStreet::Pose)) : 0;
    if (StreetStamp.Num()==Size && (!Size || FMemory::Memcmp(StreetStamp.GetData(),Layout.Bytes,Size)==0)) return;
    StreetStamp.Reset();
    if (Size) StreetStamp.Append(Layout.Bytes,Size);
    StreetAt=0;
    DynamicHeads.Reset();
    TArray<FTransform> Rows[2];
    for (uint32 I=0;I<Layout.Count;++I)
    {
        const auto Row=Layout.At(I);
        const bool Canopy=Row.Kind==KoopStreet::Shelter;
        const int32 K=Canopy ? 0 : 1;
        auto& Parts=StreetProps[K];
        if (Parts.IsEmpty() && Rows[K].IsEmpty())
        {
            const TCHAR* Id=Canopy ? TEXT("fixtures/bus-canopy") : TEXT("fixtures/campus-led");
            Parts=LiveBatches(Owner,*this,Catalog.FindRef(Id),FVector::ZeroVector);
        }
        const double Yaw=-FMath::RadiansToDegrees(FMath::Atan2(Row.S,Row.C));
        Rows[K].Emplace(FRotator(0,Yaw,0),FVector(Row.North,Row.East,Row.Up),FVector::OneVector);
        if (Parts.IsEmpty()) continue;
        for (int32 Side=0;Side<(Canopy ? 2 : 1);++Side)
        {
            const auto Head=Row.Head(Layout.Kit,Side ? 1.f : -1.f);
            DynamicHeads.Add(FStreetHead{FVector(Head.North,Head.East,Head.Up),
                Canopy ? KoopStreet::Fitting::Canopy : KoopStreet::Fitting::Campus,Head.Strength});
        }
    }
    for (int32 K=0;K<2;++K)
    for (auto& Part : StreetProps[K])
    {
        if (!Part.IsValid()) continue;
        Part->ClearInstances();
        if (!Rows[K].IsEmpty()) Part->AddInstances(Rows[K],false,false,false);
    }
}

void FKoopLiveView::PrefetchProps()
{
    CSV_SCOPED_TIMING_STAT(KoopWorld,Prefetch);
    // Request only the preferred tier of each visible asset. The normal
    // reader below still validates the whole tier and can fall back to base.
    TSet<FSoftObjectPath> Paths;
    auto Include=[&](const FString& Package)
    {
        FSoftObjectPath Path(Package+TEXT(".")+FPaths::GetCleanFilename(Package));
        auto* Found=Path.ResolveObject();
        if (!Found) Paths.Add(MoveTemp(Path));
#if WITH_EDITOR
        else TileUpload.Observe(Found);
#endif
    };
    auto IncludeModel=[&](const FString& Id)
    {
        const auto Group=Catalog.FindRef(Id);
        if (!Group) return;
        for (const auto& Value : Group->GetArrayField(TEXT("variants")))
        {
            const auto Variant=Value->AsObject();
            if (bBaseOnly && Variant->GetStringField(TEXT("tier"))!=TEXT("base")) continue;
            FString Package;
            if (Variant->TryGetStringField(TEXT("package"),Package))
            {
                if (!Package.StartsWith(TEXT("/Game/KOOP/Art/"))) continue;
                Include(Package);
            }
            else for (const auto& Part : Variant->GetArrayField(TEXT("parts")))
                Include(KoopSurfaces::PartPackage(*Part->AsObject()));
            break;
        }
    };
    for (const auto& Set : Upload->Props)
    {
        if (bBaseOnly && Set.Asset.StartsWith(TEXT("nature/"))) continue;
        IncludeModel(Set.Asset);
        if (!bBaseOnly && Set.bTree && ForestLod.GetValueOnGameThread()>0)
        {
            IncludeModel(Set.Asset+TEXT("-block"));
            IncludeModel(Set.Asset+TEXT("-far"));
        }
    }
    if (!Paths.IsEmpty())
        TileUpload.Art=UAssetManager::GetStreamableManager().RequestAsyncLoad(Paths.Array());
}

void FKoopLiveView::StageGroup(AKoopController* Owner,const FSiteInstances& Set,FVector Offset)
{
    CSV_SCOPED_TIMING_STAT(KoopWorld,Props);
    if (bBaseOnly && Set.Asset.StartsWith(TEXT("nature/"))) return;
    auto& Prepared=TileUpload.Prepared;
    if (Set.bTree && !bBaseOnly && ForestLod.GetValueOnGameThread()>0 && Owner->GetPawn())
    {
        const auto Far=Catalog.FindRef(Set.Asset+TEXT("-far"));
        const auto Mid=Catalog.FindRef(Set.Asset+TEXT("-block"));
        const bool bLocal=Upload->Level==KoopScenery::Streets;
        if (Far && Mid)
        {
            FKoopForest Stand;
            Stand.WindTile=Upload->Key;
            auto& Parts=Stand.Levels.Batches;
            const FJsonLink Models[]={Far,Mid,Catalog.FindRef(Set.Asset)};
            const int32 Num=bLocal ? 3 : 1;
            bool bValid=true;
            for (int32 I=0;I<Num;++I)
            {
                Parts[I]=LiveBatches(Owner,*this,Models[I],Offset,nullptr,false,nullptr,nullptr,true);
                if (Parts[I].IsEmpty()) { bValid=false; break; }
                for (const auto& Batch:Parts[I])
                {
                    if (!Batch.IsValid()) { bValid=false; break; }
                    Batch->SetCastShadow(I>0 && ForestShadow.GetValueOnGameThread()>0);
                    if (I==0) Batch->SetAffectDistanceFieldLighting(false);
                    const int32 Limit=FMath::Clamp(ForestDistance.GetValueOnGameThread(),0,4000)*100;
                    if (Limit>0) Batch->SetCullDistances(Limit*4/5,Limit);
                }
            }
            if (bValid)
            {
                for (const auto& Row:Parts) Prepared.Props.Append(Row);
                if (bLocal)
                {
                    Stand.Populate(Set.Transforms,Owner->GetPawn()->GetActorLocation()-Offset,FKoopForest::Lens(Owner));
                    Prepared.Forests.Add(MoveTemp(Stand));
                }
                else for (const auto& Batch:Parts[0]) Batch->AddInstances(Set.Transforms,false,false,false);
                return;
            }
            for (auto& Row:Parts) for (auto& Batch:Row) if (Batch.IsValid()) Batch->DestroyComponent();
        }
    }
    // Only complete, visible high-detail tiers may contribute a hooded
    // light. Keep the source transform local to the owning region, like
    // road heads, so a world rebase cannot leave a detached light behind.
    KoopEntry::Mount Mount;
    const bool bEntry=bCinematic && !bBaseOnly && Upload->Level==KoopScenery::Streets &&
        (Set.Asset==TEXT("models/seoul-stream-path-light-illustrative-aperture-hood") ||
         Set.Asset==TEXT("models/villa-stair-entry"));
    auto Batches=LiveBatches(Owner,*this,Catalog.FindRef(Set.Asset),Offset,nullptr,false,
                             &Set.Clock,&Prepared.SiteLights,true,bEntry ? &Mount : nullptr);
    if (Mount.Matches==1 && !Batches.IsEmpty())
    {
        const FVector Aperture(Mount.Local.N,Mount.Local.E,Mount.Local.U);
        for (const auto& Transform:Set.Transforms)
        {
            const FVector Scale=Transform.GetScale3D();
            if (!Mount.Fits({Scale.X,Scale.Y,Scale.Z})) continue;
            const FVector Position=Transform.TransformPosition(Aperture);
            const float Heading=float(Transform.GetRotation().Rotator().Yaw+180.);
            Upload->Streets.Add(FStreetHead{Position,Mount.Type,1.f,1.f,Heading});
        }
    }
    if (Set.bTree && Set.Asset!=TreeIDs[0] && Batches.IsEmpty())
        Batches=LiveBatches(Owner,*this,Catalog.FindRef(TreeIDs[0]),Offset,nullptr,false,
                            nullptr,nullptr,true);
    // An old pack may have the anchors but no usable fixture at any tier.
    // Do not leave illuminated patches beneath an absent model.
    if (Batches.IsEmpty() && (Set.Asset==TEXT("fixtures/street-led") || Set.Asset==TEXT("fixtures/alley-led")))
    {
        const auto Missing=Set.Asset==TEXT("fixtures/street-led") ?
            KoopStreet::Fitting::Mast : KoopStreet::Fitting::Utility;
        Upload->Streets.RemoveAll([Missing](const FStreetHead& Head){ return Head.Type==Missing; });
    }
    for (auto& B : Batches) if (B.IsValid())
    {
        if (Set.bTree)
        {
            const int32 Limit=FMath::Clamp(ForestDistance.GetValueOnGameThread(),0,4000)*100;
            if (Limit>0) B->SetCullDistances(Limit*4/5,Limit);
            B->SetCastShadow(Upload->Level==KoopScenery::Streets && ForestShadow.GetValueOnGameThread()>0);
        }
        if (Set.Asset.StartsWith(TEXT("nature/"))) KoopSurfaces::BankDistances(B.Get(),Set.Asset);
        else KoopSurfaces::FurnitureDistances(B.Get(),Set.Asset);
        const bool bTinted=!Set.FixtureTints.IsEmpty() && Set.FixtureTints.Num()==3*Set.Transforms.Num();
        if (bTinted) B->SetNumCustomDataFloats(3);
        B->AddInstances(Set.Transforms,false,false,false);
        if (bTinted && B->GetInstanceCount()==Set.Transforms.Num())
            B->SetCustomData(0,B->GetInstanceCount()-1,Set.FixtureTints,false);
    }
    if (Set.bTree && !Batches.IsEmpty()) Prepared.FixedTrees+=Set.Transforms.Num();
    if (Set.Asset==TEXT("nature/lawn")) Prepared.Lawn.Append(Batches);
    Prepared.Props.Append(Batches);
}

void KoopLiveInternal::ReadProps(FPendingRegion& Destination,const FJsonLink& Layout)
{
    const TArray<TSharedPtr<FJsonValue>>* Items = nullptr;
    if (!Layout->TryGetArrayField(TEXT("instances"),Items)) return;
    const TArray<TSharedPtr<FJsonValue>>* Lights = nullptr;
    if (Layout->TryGetArrayField(TEXT("lights"),Lights) && Lights->Num() <= Items->Num())
    {
        for (const auto& Light : *Lights)
        {
            const TArray<TSharedPtr<FJsonValue>>* Values = nullptr;
            if (!Light->TryGetArray(Values) || Values->Num() != 4) continue;
            double V[4];
            int32 I = 0;
            for (; I < 4; ++I)
                if (!(*Values)[I]->TryGetNumber(V[I]) || !FMath::IsFinite(V[I])) break;
            if (I == 4 && V[0] >= -100000. && V[0] <= 0. && V[1] >= 0. && V[1] <= 100000. &&
                FMath::Abs(V[2]) < 400000. && (V[3] == 0. || V[3] == 1.))
                Destination.Streets.Add(FStreetHead{FVector(V[0],V[1],V[2]),
                    V[3] == 1. ? KoopStreet::Fitting::Utility : KoopStreet::Fitting::Mast});
        }
    }
    // Worker thread. Carry opaque IDs only. A placement never supplies an
    // Unreal path and cannot touch the game thread's catalogue or UObjects.
    TMap<FString,TArray<int32,TInlineAllocator<1>>> ByAsset;
    for (const auto& Item : *Items)
    {
        if (Item->Type != EJson::Object) continue;
        const auto Row = Item->AsObject();
        FString ID;
        double Angle;
        FVector Location, Scale;
        if (!Row->TryGetStringField(TEXT("asset"),ID) || ID.IsEmpty() ||
            !Row->TryGetNumberField(TEXT("yaw"),Angle) || !FMath::IsFinite(Angle) ||
            !JsonVector(Row,TEXT("location"),Location) || !JsonVector(Row,TEXT("scale"),Scale) ||
            Scale.GetMin() <= 0) continue;
        auto& Sets=ByAsset.FindOrAdd(ID);
        const auto Clock=SiteClock(Row);
        auto* Set=Sets.FindByPredicate([&](int32 Index){return Destination.Props[Index].Clock==Clock;});
        if (!Set)
        {
            const int32 Index=Destination.Props.AddDefaulted();
            Destination.Props[Index].Asset=ID;
            Destination.Props[Index].Clock=Clock;
            for (const auto* TreeID:TreeIDs) if (ID==TreeID) Destination.Props[Index].bTree=true;
            Set=&Sets.Emplace_GetRef(Index);
        }
        auto& Instances=Destination.Props[*Set];
        Instances.Transforms.Emplace(FRotator(0,Angle,0),Location,Scale);
        if (ID==TEXT("models/wall-ac-unit") || ID==TEXT("fixtures/wall-unit-pipes") ||
            ID==TEXT("fixtures/wall-unit-hoses") || ID==TEXT("fixtures/kp-park-bench") ||
            ID==TEXT("fixtures/kp-park-bin"))
        {
            FVector Pigment;
            if (!JsonVector(Row,TEXT("fixtureTint"),Pigment) || Pigment.GetMin()<0. || Pigment.GetMax()>384.)
                Pigment=FVector(255.);
            Instances.FixtureTints.Append({float(Pigment.X/255.),float(Pigment.Y/255.),float(Pigment.Z/255.)});
        }
    }
}

void FKoopLiveView::Animate(AKoopController* Owner, const KoopLayers::Frame& Layers)
{
    CSV_SCOPED_TIMING_STAT(KoopWorld,Animate);
    const auto& Packet=Layers.Base;
    TMap<FString,TArray<FTransform>> Poses;
    TMap<FString,TArray<FVector2D>> Wheels;
    TMap<FString,TArray<float>> Parked;
    TMap<FString,TArray<float>> PaintData;
    uint32 TintIndex=0;
    const bool bPaint=VehicleTint.GetValueOnGameThread()>0;
    const auto& F = Packet.State;
    int32 Active = 0;
    const double Reach = double(CarDistance.GetValueOnGameThread())*100.;
    const FVector Eye = LivePoint(F.View.Eye);
    auto Beam = [&](const FVector& At,const FVector& Direction,const FLinearColor& Tint,float Intensity,
                    bool bHead,bool bDriver)
    {
        if (Intensity <= .001f) return;
        if (CarPool.Num() == Active) CarPool.AddDefaulted();
        auto* Spot = CarPool[Active].Get();
        if (!Spot)
        {
            Spot = NewObject<USpotLightComponent>(Owner);
            Owner->AddInstanceComponent(Spot);
            Spot->SetMobility(EComponentMobility::Movable);
            Spot->SetIntensityUnits(ELightUnits::Candelas);
            Spot->SetSourceRadius(6.f);
            // Fast moving lights leave trails in temporally filtered fog.
            if (bCinematic) Spot->SetVolumetricScatteringIntensity(0.f);
            Spot->RegisterComponent();
            CarPool[Active] = Spot;
        }
        ++Active;
        Spot->SetWorldLocationAndRotation(At+Direction*6.,Direction.Rotation());
        Spot->SetCastShadows(bHead && (bDriver || (bCinematic && FVector::DistSquared(At,Eye)<2500.*2500.)));
        Spot->SetLightColor(Tint);
        Spot->SetAttenuationRadius(bHead ? 3800.f : 430.f);
        Spot->SetInnerConeAngle(bHead ? 9.f : 24.f);
        Spot->SetOuterConeAngle(bHead ? 22.f : 58.f);
        Spot->SetIntensity(Intensity);
        Spot->SetVisibility(true);
    };
    auto Add = [&](const FString& ID, const KoopLive::Position& P, float Angle, float Scale,
                   float Pitch = 0.f, float Roll = 0.f, uint32 Signal = 0, bool bDriver = false)
    {
        if (!Catalog.Contains(ID)) return;
        const auto& Pose = Poses.FindOrAdd(ID).Emplace_GetRef(FRotator(Pitch,Angle,Roll),LivePoint(P),FVector(Scale));
        const auto* Rig = Optics.Find(ID);
        if (!Rig || bInside) return;
        const double Distance = FVector::Dist(Eye,Pose.GetLocation());
        if (!bDriver && (!(Distance < Reach) || !FMath::IsFinite(Reach))) return;
        const float Fade = bDriver ? 1.f : 1.f-FMath::SmoothStep(.66f,1.f,float(Distance/Reach));
        // Original model +Z is UE -X. Pitch, roll and steering were already
        // resolved by the game, including the driver's reversed model axis.
        for (const int Side : {-1,1})
        {
            const auto S = KoopLive::RoadBeam(Night,F.Weather,bDriver ? F.Brake : 0.f,Signal,Side);
            const FVector H = Pose.TransformPosition(FVector(Rig->Head.X,Side*Rig->Head.Y,Rig->Head.Z));
            const FVector T = Pose.TransformPosition(FVector(Rig->Tail.X,Side*Rig->Tail.Y,Rig->Tail.Z));
            const FVector Ahead = Pose.TransformVectorNoScale(FVector(-1.,Side*.045,-.105)).GetSafeNormal();
            const FVector Back = Pose.TransformVectorNoScale(FVector(1.,Side*.24,-.26)).GetSafeNormal();
            if (Side == 1 || Rig->Head.Y > .1)
                Beam(H,Ahead,FLinearColor(.82f,.9f,1.f),540.f*Fade*Rig->Power*S.Low,true,bDriver);
            if (Side == 1 || Rig->Tail.Y > .1)
            {
                const FLinearColor Tail = S.Amber > 0 ? FLinearColor(1.f,.29f,.018f) : FLinearColor(1.f,.012f,.006f);
                Beam(T,Back,Tail,9.f*Fade*Rig->Power*FMath::Max(S.Tail,.7f*S.Amber),false,false);
            }
        }
    };
    const bool bHidden=WalkBoom.Hidden || (Layers.Secondary.Options&KoopScene::Hidden)!=0;
    const bool bSeated=(Layers.Secondary.Options&KoopScene::Seated)!=0;
    if (bHidden || bSeated) Outfit.Visible(false);
    const bool bFitted=!bHidden && !bSeated && !(bBaseOnly && Survey.Count) &&
        Outfit.Apply(Owner,PeopleFolder(),F,nullptr,Survey.Count>0);
    if (F.Mode == 2)
    {
        const auto R = KoopLive::DrivenMesh(F);
        const FString ID = FString(TEXT("fleet/")) + UTF8_TO_TCHAR(F.Model);
        Add(ID,F.Player,R.Yaw,1,R.Pitch,R.Roll,0,true);
        if (F.HasWheels) Wheels.FindOrAdd(ID).Emplace(F.Steer,F.Spin);
    }
    else if (F.Mode == 3 && Layers.HasPose && !bFitted && !bHidden)
    {
        // Turned round the waist, swaying, or down on one knee.
        const auto& P = Layers.Posed;
        const FString ID = FString(TEXT("crowd/")) + UTF8_TO_TCHAR(F.Model);
        if (Catalog.Contains(ID))
            Poses.FindOrAdd(ID).Emplace(FQuat(P.Body[0],P.Body[1],P.Body[2],P.Body[3]),
                LivePoint(F.Player)+LivePoint(P.Offset),FVector(F.PlayerScale));
    }
    else if (!bFitted && !bHidden)
        Add(FString(TEXT("crowd/")) + UTF8_TO_TCHAR(F.Model),F.Player,F.Yaw,F.PlayerScale,F.Pitch,F.Roll);
    Crowd.Update(Owner,Layers,[this](const char* Name)
    {
        const FJsonLink* Entry=Catalog.Find(FString(TEXT("crowd/"))+UTF8_TO_TCHAR(Name));
        if (!Entry || !Entry->IsValid()) return false;
        const auto& Tiers=(*Entry)->GetArrayField(TEXT("variants"));
        // A hand-made higher tier has first refusal. Never paint both
        // it and the interpolated base person at the same location.
        return Tiers.Num()==1 && Tiers[0]->AsObject()->GetStringField(TEXT("tier"))==TEXT("base");
    },Survey.Count>0);
    Crowd.Phones.Append(Poses);
    Passers.Begin(Layers,Crowd);
    if (Passers.Material.IsValid())
        for (const auto& Pair:Poses)
            if (Pair.Key.StartsWith(TEXT("crowd/")))
                PaintData.FindOrAdd(Pair.Key).AddZeroed(Pair.Value.Num()*KoopPassers::Stride);
    if (Survey.Count)
        UE_LOG(LogTemp,Display,TEXT("KOOP_PEOPLE %d outfit=%d rigs=%d faces=%d posed=%d motions=%u"),
            Survey.Index,int32(bFitted),int32(Crowd.Ready),int32(Crowd.HasFaces),Crowd.Shown.Num(),Layers.Count);
    for (uint32 I = 0; I < F.Count; ++I)
    {
        if (Crowd.Shown.Contains(I)) continue;
        const auto A = Packet.At(I);
        const FString Key = FString(A.Type == 1 ? TEXT("crowd/") : TEXT("traffic/")) + UTF8_TO_TCHAR(A.Model);
        Add(Key,A.At,A.Yaw,A.Scale,A.Pitch,A.Roll,A.Signal);
        if (A.Type==1 && Passers.Material.IsValid()) Passers.Append(PaintData.FindOrAdd(Key),I,A);
        if (A.Type == 2)
        {
            Wheels.FindOrAdd(Key).Emplace(A.Steer,A.Spin);
            Parked.FindOrAdd(Key).Add(KoopLive::ParkedSignal(A.Signal) ? 1.f : 0.f);
            if (PaintMaterial.IsValid())
            {
                const uint32 RGB=bPaint ? Layers.VehicleTint.Colour(I,TintIndex) : KoopVehicleTint::White;
                const FLinearColor Paint=FLinearColor::FromSRGBColor(FColor(uint8(RGB>>16),uint8(RGB>>8),uint8(RGB),255));
                auto& Values=PaintData.FindOrAdd(Key);
                Values.Add(Paint.R);
                Values.Add(Paint.G);
                Values.Add(Paint.B);
            }
        }
    }
    for (; Active < CarPool.Num(); ++Active)
        if (CarPool[Active].IsValid()) CarPool[Active]->SetVisibility(false);
    TMap<FString,KoopTransport::Paint> ServicePaint;
    if (!bBaseOnly && !bInside && Layers.Transport.Count)
    {
        Transport.Update(Owner,Folder,Layers.Transport,Surface(Owner,KoopLive::Surface::Model),
            [&](const KoopTransport::Paint& Info,uint32 Kind) { return PaintVehicle(Owner,Info,Kind); },
            KoopLiveInternal::BuildVertex,[&](const FString& Key,const FTransform& Pose,const KoopTransport::Paint& Paint)
            {
                const FString* ID=TransportArt.Find(Key);
                if (!ID || UnavailableArt.Contains(*ID)) return false;
                auto& Batches=Actors.FindOrAdd(*ID);
                if (Batches.IsEmpty())
                {
                    auto& Parts=Motions.FindOrAdd(*ID);
                    Parts.Reset();
                    Batches=LiveBatches(Owner,*this,Catalog.FindRef(*ID),FVector::ZeroVector,&Parts,true);
                    if (Batches.IsEmpty()) { UnavailableArt.Add(*ID); return false; }
                }
                if (const auto* Found=ServicePaint.Find(*ID))
                {
                    if (!Found->SameLight(Paint)) return false;
                }
                else ServicePaint.Add(*ID,Paint);
                Poses.FindOrAdd(*ID).Add(Pose);
                return true;
            });
    }
    else Transport.Clear();
    for (auto& Pair : Actors) if (!Poses.Contains(Pair.Key))
        for (auto& B : Pair.Value) if (B.IsValid() && B->GetInstanceCount()) B->ClearInstances();
    for (auto& Pair : Poses)
    {
        auto& Batches = Actors.FindOrAdd(Pair.Key);
        auto& Parts = Motions.FindOrAdd(Pair.Key);
        if (Batches.IsEmpty())
        {
            Parts.Reset();
            PoseWindow.Observe(Pair.Key);
            Batches = LiveBatches(Owner,*this,Catalog.FindRef(Pair.Key),FVector::ZeroVector,&Parts);
        }
        const auto* Paint = ServicePaint.Find(Pair.Key);
        const auto* Angles = Wheels.Find(Pair.Key);
        const auto* Unpowered = Parked.Find(Pair.Key);
        const auto* Colours = PaintData.Find(Pair.Key);
        TArray<FTransform> Posed;
        for (int32 I=0; I<Batches.Num(); ++I)
        {
            auto* B = Batches[I].Get();
            if (!B || !Parts.IsValidIndex(I)) continue;
            const auto& M = Parts[I];
            const TArray<FTransform>* Draw = &Pair.Value;
            if ((M.bShoulder || M.bHip || M.bJet) && F.Mode == 3)
            {
                Posed.Reset(Pair.Value.Num());
                const FTransform PartPose = M.Flight(Layers);
                for (const auto& Body : Pair.Value) Posed.Add(PartPose*Body);
                Draw = &Posed;
            }
            else if ((M.bSpin || M.bSteer) && Angles && Angles->Num() == Pair.Value.Num())
            {
                Posed.Reset(Pair.Value.Num());
                for (int32 J=0; J<Pair.Value.Num(); ++J)
                {
                    const auto A = (*Angles)[J];
                    Posed.Add(M.Local(A.X,A.Y)*Pair.Value[J]);
                }
                Draw = &Posed;
            }
            if (Paint && M.ServiceLight.IsValid())
            {
                const auto Light=Paint->Illuminate(M.Lens,Night);
                M.ServiceLight->SetScalarParameterValue(TEXT("LensR"),Light.X);
                M.ServiceLight->SetScalarParameterValue(TEXT("LensG"),Light.Y);
                M.ServiceLight->SetScalarParameterValue(TEXT("LensB"),Light.Z);
            }
            if (auto* Mat = M.Light.Get())
            {
                // Hero car only. Traffic signals belong to individual instances.
                const float N = FMath::Max(Night,F.Weather == 2 || F.Weather == 3 ? .3f : 0.f);
                const float Bk = F.HasWheels ? F.Brake : 0.f;
                const float H = .44f+2.8f*N;
                Mat->SetScalarParameterValue(TEXT("Night"),1.f);
                Mat->SetScalarParameterValue(TEXT("LensR"),M.bTail ? .10f+.28f*N+1.28f*Bk : H*.78f);
                Mat->SetScalarParameterValue(TEXT("LensG"),M.bTail ? .001f+.002f*N+.003f*Bk : H*.91f);
                Mat->SetScalarParameterValue(TEXT("LensB"),M.bTail ? .003f+.005f*N+.021f*Bk : H);
            }
            if (B->GetInstanceCount() == Draw->Num())
                B->BatchUpdateInstancesTransforms(0,*Draw,false,true,true);
            else
            {
                B->ClearInstances();
                B->AddInstances(*Draw,false,false,false);
            }
            // Active and parked cars share the same lens mesh and material.
            // Update only changed masks, including a slot returning to service.
            if (M.bTrafficLens && Unpowered && !Unpowered->IsEmpty() &&
                B->GetInstanceCount()==Unpowered->Num() && B->PerInstanceSMCustomData!=*Unpowered)
                B->SetCustomData(0,Unpowered->Num()-1,MakeConstArrayView(*Unpowered),true);
            if (M.bTrafficTint && Colours && !Colours->IsEmpty() &&
                B->GetInstanceCount()*3==Colours->Num() && B->PerInstanceSMCustomData!=*Colours)
                B->SetCustomData(0,B->GetInstanceCount()-1,MakeConstArrayView(*Colours),true);
            if (M.bPasser && Colours && !Colours->IsEmpty() &&
                B->GetInstanceCount()*KoopPassers::Stride==Colours->Num() && B->PerInstanceSMCustomData!=*Colours)
                B->SetCustomData(0,B->GetInstanceCount()-1,MakeConstArrayView(*Colours),true);
        }
    }
    Passers.Finish(Owner,Crowd);
    PoseWindow.Pump(Layers,Crowd,Catalog,Actors,bInspect || bInside || bCutaway || bBaseOnly);
}

bool AKoopController::LinkLocalGame()
{
#if !UE_BUILD_SHIPPING
    if (!FParse::Param(FCommandLine::Get(),TEXT("KoopLink"))) return false;
    const FString Root = FPlatformMisc::GetEnvironmentVariable(TEXT("KOOP_LINK"));
    const FString Path = FPaths::Combine(FPaths::ProjectContentDir(),TEXT("KOOP/Runtime/World.json"));
    FString Text;
    if (Root.IsEmpty() || FPaths::IsRelative(Root) || !FPaths::DirectoryExists(Root) ||
        !FFileHelper::LoadFileToString(Text,*Path) ||
        !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text),Document) || !Document ||
        Document->GetIntegerField(TEXT("schema")) != 1 ||
        Document->GetStringField(TEXT("world")) != TEXT("seoulworld-rpg") ||
        Document->GetStringField(TEXT("unit")) != TEXT("cm"))
    {
        UE_LOG(LogTemp, Error, TEXT("KOOP_LINK requires a local session and a completed editor bake"));
        FPlatformMisc::RequestExitWithStatus(false,2);
        return true;
    }
    Live = MakeShared<FKoopLiveView>();
    Live->Folder = Root;
    Live->LibraryRevision = KoopSurfaces::LibraryRevision(*Document);
    Live->bCinematic = bCinematic;
    Live->bInspect = FParse::Param(FCommandLine::Get(),TEXT("KoopInspect"));
    if (!Live->Survey.Setup(Live->bInspect))
    {
        UE_LOG(LogTemp,Error,TEXT("KOOP_FAILED Invalid atlas review"));
        FPlatformMisc::RequestExitWithStatus(false,2);
        return true;
    }
    Live->bCompanion = !Live->bInspect && FParse::Param(FCommandLine::Get(),TEXT("KoopCompanion"));
    Live->bBaseOnly = FParse::Param(FCommandLine::Get(),TEXT("KoopBase"));
    const FString RadiusText = FPlatformMisc::GetEnvironmentVariable(TEXT("KOOP_RADIUS"));
    if (!RadiusText.IsEmpty() && (!LexTryParseString(Live->Range.Radius,*RadiusText) ||
        Live->Range.Radius < 0 || Live->Range.Radius > 1000)) Live->Range.Radius = 1;
    // Inspection captures have a fixed baked neighbourhood.
    if (!Live->bInspect)
    {
        const FString Horizon=FPlatformMisc::GetEnvironmentVariable(TEXT("KOOP_VISTA"));
        const FString Detail=FPlatformMisc::GetEnvironmentVariable(TEXT("KOOP_DISTRICT"));
        if (!LexTryParseString(Live->Range.Horizon,*Horizon) ||
            Live->Range.Horizon<0 || Live->Range.Horizon>12) Live->Range.Horizon=0;
        if (!LexTryParseString(Live->Range.Detail,*Detail) ||
            Live->Range.Detail<0 || Live->Range.Detail>5 ||
            Live->Range.Detail>Live->Range.Horizon) Live->Range.Detail=0;
    }
    Live->ReadPaint(Document);
    if (!Live->Districts.Read(Document)) Live->Districts.Reset();
    for (const auto& V : Document->GetArrayField(TEXT("groups")))
    {
        const auto G = V->AsObject();
        if (G->GetStringField(TEXT("category")) != TEXT("map"))
            Live->Catalog.Add(G->GetStringField(TEXT("id")),G);
        FString TransportKey;
        if (G->TryGetStringField(TEXT("transport"),TransportKey) && TransportKey.Len()==40 &&
            G->GetStringField(TEXT("id")).StartsWith(TEXT("transport/")) &&
            G->GetArrayField(TEXT("variants")).Num()>1)
            Live->TransportArt.Add(TransportKey,G->GetStringField(TEXT("id")));
        const FJsonLink* Rig = nullptr;
        FVector H,T;
        double Power;
        if (G->TryGetObjectField(TEXT("lenses"),Rig) && Rig->IsValid() &&
            JsonVector(*Rig,TEXT("head"),H) && JsonVector(*Rig,TEXT("tail"),T) &&
            (*Rig)->TryGetNumberField(TEXT("power"),Power) && Power > 0 && Power <= 1 &&
            H.X < 0 && T.X > 0 && H.Y >= 0 && T.Y >= 0 && H.Z > 0 && T.Z > 0 &&
            H.Size() < 3000. && T.Size() < 3000.)
            Live->Optics.Add(G->GetStringField(TEXT("id")),FVehicleLenses{H,T,float(Power)});
    }
    if (!Live->Catalog.Contains(TEXT("crowd/kr-youth-m_16")) || !Live->Catalog.Contains(TEXT("fleet/sedan_c")))
    {
        UE_LOG(LogTemp,Error,TEXT("KOOP_LINK needs the --world actor pack. Stage and bake it before launch."));
        FPlatformMisc::RequestExitWithStatus(false,2);
        return true;
    }
    SetupLighting();
    // A finite survey uses the validated frame throughout accumulation.
    // A manual inspection still accepts free-flight input.
    if (!Live->bInspect || Live->Survey.Count)
    {
        SetIgnoreLookInput(true);
        SetIgnoreMoveInput(true);
    }
    SetInputMode(FInputModeGameOnly());
    bShowMouseCursor = false;
    UE_LOG(LogTemp,Display,TEXT("KOOP_LINK waiting for the local session"));
    return true;
#else
    return false;
#endif
}

void AKoopController::DisconnectLocalGame()
{
    if (!Live) return;
    Live->Controls(this,FPlatformTime::Seconds(),true);
    Live->Remove();
    Live.Reset();
}

void AKoopController::TickLocalGame()
{
    const double Now = FPlatformTime::Seconds();
    auto& L = *Live;
    if (L.Survey.Expired(Now))
    {
        UE_LOG(LogTemp,Error,TEXT("KOOP_FAILED Atlas view %d timed out"),L.Survey.Index);
        FPlatformMisc::RequestExitWithStatus(false,2);
        return;
    }
    if (!GetPawn())
    {
        L.Controls(this,Now,true);
        return;
    }
    if (L.bInspect && L.Last)
    {
        L.Stream(this,Now);
        L.UpdateOcclusion(this,Now);
        L.UpdateBeacons(this);
        L.Trees(this);
        L.UpdateMeadow(this);
        L.UpdateSea();
        L.Lettering(this,Now);
        L.PumpLayers(this);
        L.Streets(this,Now);
        if (L.Survey.Count)
        {
            const auto* Entry=L.Loaded.Find(L.Centre);
            const bool bReady=Entry && Entry->Mesh.IsValid() && !Entry->Signs.bWaiting && !L.Exposure.Pending.IsValid() &&
                !Entry->Forests.ContainsByPredicate([](const auto& Stand){return Stand.bUpdating;});
            if (bReady && !L.Survey.Frames)
            {
                int32 Counts[3]={};
                for (const auto& Stand:Entry->Forests)
                    for (int32 K=0;K<3;++K) Counts[K]+=Stand.Levels.Count[K];
                UE_LOG(LogTemp,Display,TEXT("KOOP_FOREST %d near=%d block=%d far=%d fixed=%d"),
                    L.Survey.Index,Counts[2],Counts[1],Counts[0],Entry->FixedTrees);
            }
            if (L.Survey.Advance(Now,L.Centre,bReady ? Entry->Props.Num() : -1,
                                 bReady ? Entry->Signs.Visible : 0))
                L.Last=0;
        }
        return;
    }
    const FString File = FPaths::Combine(L.Folder,L.Survey.Input());
    TArray<uint8> Bytes;
    KoopLayers::Frame Layers;
    const auto& Packet=Layers.Base;
    const int64 FrameBytes=IFileManager::Get().FileSize(*File);
    if (FrameBytes>=int64(sizeof(KoopLive::Frame)) && FrameBytes<=8*1024*1024 &&
        FFileHelper::LoadFileToArray(Bytes,*File) && Layers.Open(Bytes.GetData(),Bytes.Num()))
    {
        const auto& F = Packet.State;
        if (F.Session != L.Session)
        {
            L.Remove();
            // The inspection run can jump hundreds of kilometres between
            // frames. Reclaim the previous city before measuring the next
            // one, without forcing collections during normal gameplay.
            if (L.Survey.Count && L.Session && GEngine) GEngine->ForceGarbageCollection(true);
            L.Session = F.Session;
            L.GameRequest = L.ViewRequest = 0;
            L.ShowGame(0);
            L.InviteLayers();
            L.Sequence = L.Last = 0;
            L.LookX = L.LookY = L.Mask = 0;
            L.FractionX = L.FractionY = 0;
        }
        if (F.Serial > L.Last && F.East > -1000 && F.East < 1000 && F.South > -1000 && F.South < 1000)
        {
            L.Seen = Now;
            L.Last = F.Serial;
            const FIntPoint Centre(F.East,F.South);
            if (L.Centre != Centre)
            {
                CSV_SCOPED_TIMING_STAT(KoopWorld,Rebase);
                L.StepRelief(Now,false,TEXT("move"));
                L.Centre = Centre;
                L.Outer.Rebase(Centre);
                L.SignAt = 0.;
                L.StreetAt = 0;
                L.ScanAt = 0;
                L.CancelUpload();
                L.PoseWindow.Clear();
                L.BatchReady.Reset();
                L.NextRegion=0;
                TArray<FIntPoint> Removed;
                for (auto It=L.Loaded.CreateIterator(); It; ++It)
                    if (L.Range.Wants(Centre.X,Centre.Y,It.Key().X,It.Key().Y,It.Value().Level,
                                      L.Range.Horizon>0 ? 1 : 0))
                        It.Value().Move(FrameOffset(It.Key(),Centre));
                    else
                    {
                        if (It.Value().Ground.IsValid() && It.Value().Ground->Fine) Removed.Add(It.Key());
                        It.Value().Dispose(ETileExit::MovedOut);
                        It.RemoveCurrent();
                    }
                for (const auto& Cell : Removed) L.JoinNeighbours(Cell);
            }
            APawn* Pawn = GetPawn();
            // Layers is a validated, local copy of the frame. Keep the
            // producer, replay packet, active save and heading untouched.
            const bool bFreeLens=Layers.Secondary.Enclosed(
                [&L](const KoopScene::Pose& Row){return L.Secondary.Visible(Row);}) ||
                (Layers.Secondary.Options&(KoopScene::Hidden|KoopScene::Seated))!=0;
            const FVector Adjusted=L.RailCamera(F,L.FitCamera(F,Now,bFreeLens),Now,bFreeLens);
            L.FitRailSight(F,Adjusted,bFreeLens);
            Layers.Base.State.View.Eye={float(Adjusted.X),float(Adjusted.Y),float(Adjusted.Z)};
            if (Pawn)
            {
                const auto& V = F.View;
                const FRotator R = FRotationMatrix::MakeFromXZ(LivePoint(V.Ahead),LivePoint(V.Up)).Rotator();
                Pawn->SetActorEnableCollision(false);
                Pawn->SetActorLocationAndRotation(LivePoint(V.Eye),R,false,nullptr,ETeleportType::TeleportPhysics);
                SetControlRotation(R);
                int32 Width = 0, Height = 0;
                GetViewportSize(Width,Height);
                const float Aspect = Width > 0 && Height > 0 ? float(Width)/Height : V.Aspect;
                // KWF sends a vertical lens. The camera manager converts its
                // horizontal FOV back using this source aspect on MaintainY.
                // Leaving the default 4:3 here widens a 65 degree 16:9 shot
                // to almost 81 degrees. Keep free inspection independent.
                if (PlayerCameraManager) PlayerCameraManager->DefaultAspectRatio=Aspect;
                FOV(FMath::RadiansToDegrees(2.f*FMath::Atan(Aspect*FMath::Tan(FMath::DegreesToRadians(.5f*V.VerticalFov)))));
            }
            const float Daylight = FMath::SmoothStep(-6.f,7.f,F.Altitude);
            const auto Air=KoopWeather::World(Layers);
            const auto Ray = AimSun(FRotator(-F.Altitude,F.Azimuth+180.,0),
                DirectLight(F.Altitude) * (1.f-.65f*Air.Cloud));
            Sun->SetLightColor(FLinearColor::LerpUsingHSV(FLinearColor(1.f,.42f,.18f),
                FLinearColor(1.f,.93f,.78f),FMath::SmoothStep(0.f,15.f,F.Altitude)));
            Moon->SetWorldRotation(FRotator(-F.MoonAltitude,F.MoonAzimuth+180.,0));
            Moon->SetIntensity(.45f * F.MoonFraction * (1.f-Daylight) *
                FMath::SmoothStep(0.f,12.f,F.MoonAltitude) * (1.f-.8f*Air.Cloud));
            Sky->SetIntensity(SkyLightLevel(Daylight,Air.Cloud)*(1.f+3.f*Air.Flash));
            Haze->SetFogDensity(.014f+.028f*Air.Cloud+.025f*F.Wet+
                FMath::Max(.055f*Air.Dust,F.Weather == 1 ? .055f : 0.f));
            const float Dust=Air.Dust*Layers.Atmosphere.Yellow;
            Sky->SetLightColor(FLinearColor(1.f,1.f-.11f*Dust,1.f-.29f*Dust));
            L.Secondary.Submit(Layers.Labels.Items ? Layers.Labels : Layers.Secondary);
            L.Interior(this,Packet,Layers.Secondary.Enclosed(
                [&L](const KoopScene::Pose& Row){return L.Secondary.Visible(Row);}));
            if (L.bBaseOnly || L.bInside || !Layers.Activities.Count) L.Activities.Clear();
            else L.Activities.Submit(L.Folder,Layers.Activities,Centre);
            if (L.bCutaway)
            {
                Sky->SetIntensity(Layers.Secondary.Ambient/PI);
                Sky->SetLightColor(FLinearColor(.94f,.96f,1.f));
                Sun->SetIntensity(Layers.Secondary.Key);
                Sun->SetLightColor(FLinearColor(1.f,.97f,.91f));
                Sun->SetWorldRotation(FVector(-4.,3.,-8.).Rotation());
                Moon->SetIntensity(0);
                Haze->SetFogDensity(0);
            }
            else if (L.bInside)
            {
                Sky->SetIntensity(Packet.Room.Ambient);
                Sun->SetIntensity(.5f*Packet.Room.Ambient);
                Moon->SetIntensity(0);
                Haze->SetFogDensity(0);
            }
            L.Fixtures(this,L.bInside || L.bCutaway || L.bBaseOnly ? KoopStreet::Batch{} : Layers.Fixtures);
            const bool Outside=!L.bInside && !L.bCutaway;
            const float CityGlow=Layers.Stars.Stars ? Layers.Stars.Sky.Glow : .55f;
            UpdateExterior(F.Altitude,Air.Cloud,Dust,Outside,F.MoonFraction,CityGlow);
            L.Stars.Draw(this,Layers.Stars,LivePoint(F.View.Eye),Air.Cloud,Air.Dust,Outside);
            L.Observer=LivePoint(F.Player);
            L.BeaconEye=LivePoint(F.View.Eye);
            L.BeaconMs=FMath::Fmod(double(F.Hour)+15.,24.)*3600000.;
            L.BeaconGlow=Outside && !L.bBaseOnly ? 1.f-Daylight : 0.f;
            L.BeaconMist=F.Weather==1 ? 1.f : F.Weather==2 || F.Weather==3 ? .7f : 0.f;
            L.WindState=Outside && !L.bBaseOnly ? Layers.Turbines : KoopWindFarms::Weather{};
            L.Windows(Layers,Outside ? Ray : FLinearColor::Black);
            L.SampledWind=KoopTreeWind::Pressure(F.Wind.X,F.Wind.Y);
            L.SeaAir.R=FMath::Clamp(F.Wind.X,-30.f,30.f);
            L.SeaAir.G=FMath::Clamp(F.Wind.Y,-30.f,30.f);
            L.Weather(1.f-Daylight,Outside ? Air.Wet : 0.f,Outside ? Air.Snow : 0.f,
                Outside && F.Weather==2 ? Layers.Atmosphere.Density : 0.f);
            L.Shower.Set(Layers,Daylight);
            L.MeadowInfo=Layers.Meadow;
            L.Animate(this,Layers);
        }
    }
    if (!L.Last) return;
    int32 ViewWidth=0,ViewHeight=0;
    GetViewportSize(ViewWidth,ViewHeight);
    if (Now-L.Seen>.5) L.Activities.Clear();
    L.PumpLayers(this);
    L.Shower.Draw(this,Now,!L.bBaseOnly && !L.bInside && !L.bCutaway && Now-L.Seen<=.5,ViewHeight);
    UGameViewportClient* Client = GetWorld()->GetGameViewport();
    const bool bFocused = Client && Client->Viewport && Client->Viewport->HasFocus();
    const bool bChanged=L.SwitchView(this,Client,bFocused,Now);
    L.Controls(this,Now,bChanged || (L.bInside && !L.Room.IsValid()) || !bFocused || Now-L.Seen > .5);
    L.Stream(this,Now);
    L.UpdateOcclusion(this,Now);
    L.UpdateBeacons(this);
    L.Trees(this);
    L.UpdateMeadow(this);
    L.UpdateSea();
    L.Lettering(this,Now);
    L.Streets(this,Now);
}
