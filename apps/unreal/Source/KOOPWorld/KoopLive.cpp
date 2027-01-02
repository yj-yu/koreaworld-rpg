#include "KoopGameMode.h"
#include "KoopFrame.h"
#include "KoopFrameReader.h"
#include "KoopActorUpdates.h"
#include "KoopBlocks.h"
#include "KoopScenery.h"
#include "KoopChannelTerrain.h"
#include "KoopEdges.h"
#include "KoopRelief.h"
#include "KoopSurfaces.h"
#include "KoopLakePhase.h"
#include "KoopMeshLifetime.h"
#include "KoopDress.h"
#include "KoopCrowdLayer.h"
#include "KoopPasserLayer.h"
#include "KoopPosePrefetchLayer.h"
#include "KoopWeatherLayer.h"
#include "KoopHaze.h"
#include "KoopSunAim.h"
#include "KoopCloudLayer.h"
#include "KoopRainbowLayer.h"
#include "KoopMoonLayer.h"
#include "KoopStarLayer.h"
#include "KoopMeadowLayer.h"
#include "KoopSeaLayer.h"
#include "KoopSeaLightLayer.h"
#include "KoopWalkLayer.h"
#include "KoopWindFarmLayer.h"
#include "KoopTurfLayer.h"
#include "KoopCanopyLayer.h"
#include "KoopTransportLayer.h"
#include "KoopActivityLayer.h"
#include "KoopSkylineLayer.h"
#include "KoopHanLayer.h"
#include "KoopPoolLayer.h"
#include "KoopSceneLayer.h"
#include "KoopMatchLayer.h"
#include "KoopRosterLayer.h"
#include "KoopShopLayer.h"
#include "KoopOnsongLayer.h"
#include "KoopSiteSeasonLayer.h"
#include "KoopSurvey.h"
#include "KoopDistrictView.h"
#include "KoopLandmark.h"
#include "KoopSeatLayer.h"
#include "KoopHallLayer.h"
#include "KoopGiwa.h"
#include "KoopEaveLayer.h"
#include "KoopLanternLayer.h"
#include "KoopCanopyLight.h"
#include "KoopPassageLayer.h"
#include "KoopPavement.h"
#include "Engine/AssetManager.h"
#include "Engine/StreamableManager.h"
#include "KoopTrees.h"
#include "KoopRoad.h"
#include "KoopLocalLights.h"
#include "KoopVehicleLights.h"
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
#include "HAL/PlatformFileManager.h"
#include "GenericPlatform/GenericPlatformFile.h"
#include "InputCoreTypes.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/PackageName.h"
#include "UObject/StrongObjectPtr.h"
#include "Misc/Paths.h"
#include "Misc/PackageName.h"
#include "ProfilingDebugging/CsvProfiler.h"
#include "ProceduralMeshComponent.h"
#include "ProfilingDebugging/CsvProfiler.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "UnrealClient.h"
#include "Widgets/SWindow.h"

// Join per-frame counters to UE's own game, render and optional GPU timings.
// No separate recorder, player identifiers, coordinates or gameplay data.
CSV_DEFINE_CATEGORY(KOOP, true);

// Use the engine CSV capture to separate CPU-side streaming, frame processing
// and animation from render thread, shader compilation and GPU stalls.
CSV_DEFINE_CATEGORY(KoopWorld,true);

// A developer second view. The normal game, editor bake and packaged build
// never start a process or listen on a port. The link is disabled in Shipping.
namespace KoopLiveInternal
{
using FJsonLink = TSharedPtr<FJsonObject>;
static TAutoConsoleVariable<int32> ShowRainbow(
    TEXT("r.KOOP.Rainbow"),1,
    TEXT("Show the original game's primary and secondary bows after a shower."));
static TAutoConsoleVariable<int32> ShowMoon(
    TEXT("r.KOOP.Moon"),1,
    TEXT("Paint the game moon from the same observations as the telescope."));
static TAutoConsoleVariable<int32> ShowStars(
    TEXT("r.KOOP.Stars"),1,
    TEXT("Show the game's original star catalogue and planets under the local sky."));
static TAutoConsoleVariable<int32> OriginalVisibility(
    TEXT("r.KOOP.Visibility"),1,
    TEXT("Drive height fog from the game's visibility range and sky colour. 0 uses the previous weather estimate."));
static TAutoConsoleVariable<int32> VolumeClouds(
    TEXT("r.KOOP.Clouds"),1,
    TEXT("Trace the game's live cloud cover in the cinematic and 1080p views. 0 keeps atmospheric haze only."));
static TAutoConsoleVariable<int32> ReuseActorPoses(
    TEXT("r.KOOP.ReuseActorPoses"),1,
    TEXT("Keep identical live actor transforms on registered mesh parts. 0 submits every batch."));
static TAutoConsoleVariable<int32> TileLookahead(
    TEXT("r.KOOP.TileLookahead"),1,
    TEXT("In cinematic mode, read one more batch while the current one uploads. 0 serializes reads."));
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
static TAutoConsoleVariable<int32> StreetShadowLimit(
    TEXT("r.KOOP.StreetShadowLimit"),12,
    TEXT("Cinematic local street shadows (0-64). Does not limit visible lights."));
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
static TAutoConsoleVariable<int32> TrafficShadowLimit(
    TEXT("r.KOOP.TrafficShadowLimit"),3,
    TEXT("Cinematic vehicles with low-beam shadows (0-16). Driver lights are separate."));
static TAutoConsoleVariable<int32> DriverShadows(
    TEXT("r.KOOP.DriverShadows"),1,
    TEXT("Cast shadows from the player's headlights. 0 keeps the beams only."));
static TAutoConsoleVariable<int32> PitchLights(
    TEXT("r.KOOP.PitchLights"),1,
    TEXT("Use the nearby ballpark lamp banks in cinematic mode. 0 keeps the source paint."));
static TAutoConsoleVariable<int32> LanternLights(
    TEXT("r.KOOP.LanternLights"),1,
    TEXT("Light the paving under nearby paper strings. 0 keeps the original glowing paper."));
struct FVehicleLenses
{
    FVector Head;
    FVector Tail;
    float Power;
};
struct FVehicleLights
{
    FTransform Pose;
    const FVehicleLenses* Rig;
    KoopLocalLights::Vehicle Output;
};
struct FStreetHead
{
    FVector Centre;
    KoopStreet::Fitting Type;
    float Gain = 1.f;
    float Spread = 1.f;
    float Yaw = 0.f;
    bool bOnsong = false;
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
using FInstanceList = TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>>;

struct FLivePoses
{
    TArray<FTransform> Bodies;
    TArray<FVector2D> Axles;
    const FVector2D* Wheels() const
    {
        return Axles.Num() == Bodies.Num() ? Axles.GetData() : nullptr;
    }
    void Reset() { Bodies.Reset(); Axles.Reset(); }
};

struct FLiveModel
{
    FInstanceList Batches;
    TArray<FPartMotion> Parts;
    FLivePoses Previous, Pending;
    bool bUploaded = false;

    void Hide()
    {
        if (Previous.Bodies.IsEmpty()) return;
        for (auto& B : Batches) if (B.IsValid() && B->GetInstanceCount()) B->ClearInstances();
        Previous = {};
        Pending = {};
        bUploaded = false;
    }
    void Commit(bool bReady)
    {
        Swap(Previous,Pending);
        Pending.Reset();
        bUploaded = bReady;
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
    KoopSkyline::FStrip Lamps;
    TSharedPtr<KoopHanShow::FPatch> River;
    TArray<FTransform> Transforms;
    TArray<float> FixtureTints;
    bool bTree=false;
    int32 VisibleFrom=KoopScenery::Streets;
};
// Reuse the original addTrees matrices including the sampled elevation.
// Resampling here would bury the island pines and move the bridge trees.
using FTreeRows = TArray<TSharedPtr<FJsonValue>>;
bool ReadGardenTrees(const FTreeRows& Trees,FSiteInstances& Set,double NorthCm=0.)
{
    if (Trees.IsEmpty() || Trees.Num()>128) return false;
    for (const auto& Tree:Trees)
    {
        const TArray<TSharedPtr<FJsonValue>>* Row=nullptr;
        if (!Tree.IsValid() || !Tree->TryGetArray(Row) || !Row || Row->Num()!=5) return false;
        double V[5];
        for (int32 I=0;I<5;++I)
        {
            const auto& Number=(*Row)[I];
            if (!Number.IsValid() || Number->Type!=EJson::Number ||
                !Number->TryGetNumber(V[I]) || !FMath::IsFinite(V[I])) return false;
        }
        if (V[0]<-100000 || V[0]>NorthCm || V[1]<0 || V[1]>100000 || FMath::Abs(V[2])>400000 ||
            V[3]<=0 || V[3]>100 || FMath::Abs(V[4])>180) return false;
        Set.Transforms.Emplace(FRotator(0,V[4],0),FVector(V[0],V[1],V[2]),FVector(V[3]));
    }
    Set.bTree=true;
    return true;
}
void AddGardenTrees(const FJsonLink& Group,TArray<FSiteInstances>& Displays)
{
    const auto& Variants=Group->GetArrayField(TEXT("variants"));
    if (Variants.Num()!=1 || !Variants[0].IsValid() || Variants[0]->Type!=EJson::Object) return;
    const FJsonLink* Garden=nullptr;
    const FTreeRows* Trees=nullptr;
    if (!Variants[0]->AsObject()->TryGetObjectField(TEXT("garden"),Garden) || !Garden ||
        !(*Garden)->TryGetArrayField(TEXT("trees"),Trees) || !Trees) return;
    FSiteInstances Pines;
    Pines.Asset=TreeIDs[0];
    Pines.VisibleFrom=KoopScenery::District;
    if (ReadGardenTrees(*Trees,Pines)) Displays.Add(MoveTemp(Pines));
}
template<class Visitor>
void VisitPalaceTrees(const FJsonLink& Variant,Visitor Visit)
{
    const FJsonLink *Survey=nullptr,*Grounds=nullptr,*Trees=nullptr;
    if (!Variant || !Variant->TryGetObjectField(TEXT("palaceSurvey"),Survey) || !Survey ||
        !(*Survey)->TryGetObjectField(TEXT("grounds"),Grounds) || !Grounds ||
        !(*Grounds)->TryGetObjectField(TEXT("trees"),Trees) || !Trees) return;
    constexpr const TCHAR* Species[]={TEXT("pine"),TEXT("zelk"),TEXT("gink")};
    static_assert(UE_ARRAY_COUNT(Species)==UE_ARRAY_COUNT(TreeIDs));
    for (int32 Kind=0;Kind<KoopTrees::Groups::Kinds;++Kind)
    {
        const FTreeRows* Rows=nullptr;
        if ((*Trees)->TryGetArrayField(Species[Kind],Rows) && Rows &&
            !Rows->IsEmpty() && Rows->Num()<=128) Visit(Kind,*Rows);
    }
}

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
    TArray<KoopChannelTerrain::FPatch> Channels;
    KoopChannelTerrain::FPatch* PatchFor(const FString& Id)
    {
        return Channels.FindByPredicate([&](const KoopChannelTerrain::FPatch& P){return P.Asset==Id;});
    }
    double ReadSeconds=0.;
    bool bPrefetched=false;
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
                          const TMap<FIntPoint,int32>& Resident,const TArray<KoopChannelTerrain::FPlan>& Channels,bool bShelter)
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
        // A rotated bridge can share its cell with a second crossing.
        // Split only certified ground faces, on this worker. A missing or
        // moved host keeps the intact terrain and skips its recessed tier.
        if (Job.Level==KoopScenery::Streets && !Payload->Data.IsEmpty() &&
            Payload->Data[0].Key==KoopLive::Surface::Terrain)
            for (const auto& Plan:Channels)
            {
                if (Plan.Cell!=Job.Key) continue;
                const auto* Site=Payload->Props.FindByPredicate([&](const FSiteInstances& Set)
                    {return Set.Asset==Plan.Asset;});
                if (!Site || Site->Transforms.Num()!=1) continue;
                const FTransform& Pin=Site->Transforms[0];
                if (!Pin.GetLocation().Equals(Plan.Pin,.5) ||
                    !Pin.GetScale3D().Equals(FVector::OneVector,.00001) ||
                    !Pin.GetRotation().Equals(FRotator(0,Plan.Yaw,0).Quaternion(),.00001)) continue;
                KoopChannelTerrain::FPatch Patch;
                if (KoopChannelTerrain::Cut(Plan,Payload->Data[0].Value,Patch))
                {
                    Decoded+=Patch.Bytes();
                    Payload->Channels.Add(MoveTemp(Patch));
                }
            }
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
    bool bVertexLight=false, bNightOnly=false, bPanes=false, bWeatherOnly=false, bOutdoorFinish=false;
    bool bRunoff=false;
    void SurfaceWeather(float Wet, float Rate, float Snow) const
    {
        if (!bPanes && !bWeatherOnly && !bOutdoorFinish) return;
        if (auto* Mat=Material.Get())
        {
            Mat->SetScalarParameterValue(TEXT("Wetness"),Wet);
            if (bPanes || bRunoff) Mat->SetScalarParameterValue(TEXT("RainRate"),Rate);
            if (bWeatherOnly || bOutdoorFinish) Mat->SetScalarParameterValue(TEXT("SnowCover"),Snow);
        }
    }
    void Apply(uint32 Phase,float Night) const
    {
        if (bWeatherOnly) return;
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

// Bind only when the owning tile is published. A replacement can spend
// several ticks in staging while the old tile is still visible.
struct FYardPart
{
    TWeakObjectPtr<UInstancedStaticMeshComponent> Batch;
    TWeakObjectPtr<UMaterialInstanceDynamic> Material;
    int32 Slot=0;

    void Apply(const KoopYard::Sample& Data) const
    {
        auto* Mesh=Batch.Get();
        if (!Mesh || !Slot) return;
        if (Slot>4)
        {
            if (auto* Mat=Material.Get())
            {
                if (Slot==5) Mat->SetScalarParameterValue(TEXT("PicnicMask"),float(Data.Mats));
                if (Slot==6) Mat->SetScalarParameterValue(TEXT("BrookFlow"),Data.Flow);
            }
            return;
        }
        if (!Data.Visible(Slot-1))
        {
            if (Mesh->GetInstanceCount()) Mesh->ClearInstances();
            return;
        }
        // Both frames use the player's current kilometre origin. Convert
        // via the batch's live transform even on a tile rebase.
        const auto& P=Data.Piece[Slot-1];
        const FTransform Pose(FQuat(P.X,P.Y,P.Z,P.W).GetNormalized(),LivePoint(P.At));
        FTransform Last;
        if (!Mesh->GetInstanceCount()) Mesh->AddInstance(Pose,true);
        else if (Mesh->GetInstanceTransform(0,Last,true) && !Last.Equals(Pose,1.e-5))
            Mesh->UpdateInstanceTransform(0,Pose,true,true,true);
    }
};

struct FYardView
{
    FYardPart Active[6];
    KoopYard::Sample Current;
    void Attach(const FYardPart& Part)
    {
        Active[Part.Slot-1]=Part;
        Part.Apply(Current);
    }
    void Update(const KoopYard::Sample& Next)
    {
        if (!Current.Flags && !Next.Flags) return;
        for (uint32 I=0;I<4;++I)
            if (Current.Visible(I) || Next.Visible(I)) Active[I].Apply(Next);
        if (Current.Mats!=Next.Mats) Active[4].Apply(Next);
        if (Current.Flow!=Next.Flow) Active[5].Apply(Next);
        Current=Next;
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
    TSharedPtr<FKoopCanopyLight> Canopy;
    TSharedPtr<FKoopPassageLayer> Passage;
    TArray<FYardPart> Outdoor;
    TArray<FKoopSeatLayer> Stands;
    TArray<FKoopEaveLayer> Eaves;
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
        for (auto& Stand:Stands) Stand.Pitch.Clear();
        if (Canopy) Canopy->Clear();
        Canopy.Reset();
        if (Passage) Passage->Clear();
        Passage.Reset();
        Stands.Reset();
        Eaves.Reset();
        CSV_SCOPED_TIMING_STAT(KoopWorld,Dispose);
        Signs.Release();
        LocalLamps.Reset();
        SiteLights.Reset();
        Outdoor.Reset();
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
    int32 Ticks=0, Rebases=0;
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
    TArray<KoopChannelTerrain::FPlan> Channels;
    TMap<FIntPoint,TArray<FSiteInstances>> Displays;
    FKoopHanLayer Han;
    FKoopPoolLayer Pools;
    FKoopShopLayer Shops;
    FKoopWindbreakLayer Windbreaks;
    FKoopOnsongLayer Onsong;
    FKoopSiteSeasonLayer SiteSeason;
    TArray<TWeakObjectPtr<UMaterialInstanceDynamic>> FixtureWeather;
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
    TMap<FString,FLiveModel> Actors;
    TMap<int32,TWeakObjectPtr<UMaterialInstanceDynamic>> Materials;
    KoopSkyline::FView Skyline;
    KoopClouds::Layer Clouds;
    KoopRainbow::Layer Rainbow;
    KoopMoon::Layer Lunar;
    KoopStars::Layer Stars;
    struct FTowerWash
    {
        TArray<TWeakObjectPtr<UMaterialInstanceDynamic>> Materials;
        FLinearColor Current=FLinearColor::Black;

        void Bind(UMaterialInstanceDynamic* Mat)
        {
            Materials.RemoveAllSwap([](const auto& M){return !M.IsValid();});
            Materials.Emplace(Mat);
            Mat->SetVectorParameterValue(TEXT("TowerWash"),Current);
        }
        void Update(const KoopTowerLight::Tint& P)
        {
            const FLinearColor Next(P.R,P.G,P.B);
            if (Next==Current) return;
            Current=Next;
            for (auto& Item:Materials)
                if (auto* Mat=Item.Get()) Mat->SetVectorParameterValue(TEXT("TowerWash"),Current);
        }
    } Tower;
    FKoopPavement Pavement;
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
    KoopLocalLights::Pool<KoopLocalLights::Anchor> StreetSlots;
    TArray<FStreetHead> VisibleHeads;
    FVector LightFocus = FVector::ZeroVector;
    KoopStreet::StreetLights StreetPlan;
    KoopShop::FLayer ShopLights;
    TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> StreetProps[2];
    TArray<uint8> StreetStamp;
    TArray<FStreetHead> DynamicHeads;
    void Fixtures(AKoopController* Owner,const KoopStreet::Batch& Layout);
    TMap<FString,FVehicleLenses> Optics;
    TArray<TWeakObjectPtr<USpotLightComponent>> CarPool;
    KoopLocalLights::Pool<uint32> CarSlots;
    void Headlights(AKoopController* Owner,TArrayView<const FVehicleLights> Cars);
    double StreetAt = 0;
    TWeakObjectPtr<UProceduralMeshComponent> Room,Trays;
    TFuture<FIncoming> PendingTrays;
    uint32 Serving=0;
    KoopTransport::FView Transport;
    KoopActivity::FView Activities;
    KoopScene::FView Secondary;
    KoopMatch::FView Sports;
    KoopRoster::FView Roster;
    FKoopHallLayer Hall;
    FYardView Yards;
    TSharedPtr<FKoopGiwa> Roofs;
    KoopDistrict::FView Districts;
    TFuture<FIncoming> Furniture;
    uint32 RoomSerial = 0;
    KoopLayers::RoomSections RoomLayout;
    float Night = 0, Wet = 0, Snow = 0, RainRate = 0;
    float WindowRates[4]={.36f,0.f,.36f,.36f};
    FLinearColor RecessSun = FLinearColor::Black;
    KoopWeather::FShower Shower;
    FKoopHaze Visibility;
    KoopMeadow::FLayer Meadow;
    KoopTurf::FLayer Understory;
    KoopCanopy::FLayer Exposure;
    TStrongObjectPtr<UMaterialInterface> TurfMaterial;
    KoopMeadow::Header MeadowInfo{};
    TStrongObjectPtr<UMaterialInterface> MeadowMaterial,PaintMaterial;
    bool bHideLawn=false;
    KoopSky::FCatalogue NightSky;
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
    KoopSunAim::Rig Aim;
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
    bool bCycleCamera = false;
    bool bPassage=false, bSheltered=false, bBlockO=false;
    TWeakPtr<FKoopPassageLayer> Entrance;
    // Layer views borrow this storage for one tick, including during a
    // session change. Do not release it from Remove() while a frame is open.
    TArray<uint8> PacketBytes;
    bool ReadFrame(KoopLayers::Frame& Layers)
    {
        CSV_SCOPED_TIMING_STAT(KOOP, ReadLatest);
        const FString File=FPaths::Combine(Folder,Survey.Input());
        auto& Files=FPlatformFileManager::Get().GetPlatformFile();
        TUniquePtr<IFileHandle> Input(Files.OpenRead(*File,true));
        if (!Input) return false;
        const int64 Size=Input->Size();
        const auto Result=KoopFrameReader::Copy(Size,Session,Last,
            [&](uint8* Target,std::size_t Count){return Input->Read(Target,int64(Count));},
            [&](std::size_t Count)
            {
                PacketBytes.SetNumUninitialized(int32(Count),EAllowShrinking::No);
                return PacketBytes.GetData();
            });
        const int64 BytesRead=Input->Tell();
        if (BytesRead<0 || BytesRead>KoopFrameReader::Limit) return false;
        CSV_CUSTOM_STAT(KOOP, FrameBytesRead, int32(BytesRead), ECsvCustomStatOp::Set);
        CSV_CUSTOM_STAT(KOOP, SkippedFrames, int32(Result==KoopFrameReader::Result::Repeated), ECsvCustomStatOp::Set);
        if (Result!=KoopFrameReader::Result::Copied || BytesRead!=Size) return false;
        Input.Reset();
        return Layers.Open(PacketBytes.GetData(),PacketBytes.Num());
    }
    KoopScenery::ReadWindow Reads;
    double KeyAt = 0, Seen = 0, FocusedAt = 0;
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

    void OfferExtensions(uint32 Features,uint32 Extra)
    {
        // Floor sections have no art dependency. Sports additionally
        // require the secondary scene and a working pose material.
        uint32 Capability=4u | 8192u | (Extra<<KoopLayers::ExtensionShift); // Room visibility and independent table settings.
        if ((Features&KoopLayers::WeatherData) && Rainbow.Ready()) Capability|=512u;
        if ((Features&KoopLayers::WeatherData) && Lunar.Ready()) Capability|=1024u;
        if ((Features&KoopLayers::WeatherData) && Stars.Ready()) Capability|=2048u;
        if ((Features&KoopLayers::WeatherData) && bCinematic && !bBaseOnly) Capability|=4096u;
        if ((Features&KoopLayers::LandmarkData) && bCinematic && !bBaseOnly &&
            Catalog.Contains(FKoopPassageLayer::Id())) Capability|=16384u;
        if ((Features&KoopLayers::RiverData) && Pools.bAvailable) Capability|=32768u;
        // Namsan has the same wash projection on its authored raster levels.
        if ((Features&KoopLayers::SkylineData) && bCinematic && !bBaseOnly &&
            Catalog.Contains(TEXT("models/heroes/namsan-tower"))) Capability|=16u;
        if ((Features&KoopLayers::StreetData) && (Catalog.Contains(TEXT("exhibits/kuju-yard/0")) ||
            Catalog.Contains(TEXT("exhibits/hoeryong-walk-street/0")) ||
            Catalog.Contains(TEXT("exhibits/onsong-park/0")))) Capability|=256u;
        if ((Features&KoopLayers::StreetData) && Onsong.Group) Capability|=8u;
        if ((Features&KoopLayers::SceneData) && Sports.Material())
        {
            Capability|=3u;
            if (Sports.Material(true)) Capability|=32u;
            if (Roster.Material())
            {
                Capability|=64u;
                if (bCinematic) Capability|=128u;
            }
        }
        TArray<uint8> Offer;
        Offer.Append(reinterpret_cast<const uint8*>("KXB1"),4);
        Offer.Append(reinterpret_cast<const uint8*>(&Session),4);
        Offer.Append(reinterpret_cast<const uint8*>(&Capability),4);
        const FString Path=FPaths::Combine(Folder,TEXT("Features2.kxl"));
        const FString Temp=Path+TEXT(".partial");
        if (!FFileHelper::SaveArrayToFile(Offer,*Temp) || !IFileManager::Get().Move(*Path,*Temp,true))
            UE_LOG(LogTemp,Warning,TEXT("KOOP_LINK no optional layer acknowledgement"));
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
        uint32 Features=KoopLayers::Supported(Crowd.Ready,Crowd.HasFaces,Crowd.Handsets.Ready(),
            Crowd.Flyers.Ready(),Crowd.Skewers.Ready(),Crowd.Umbrellas.Ready(),Crowd.Cups.Ready() && Crowd.Iced.Ready(),Crowd.HasBags());
        if (!bCinematic) Features&=~uint32(KoopLayers::PavementData|KoopLayers::SkylineData);
        else if (!FPackageName::DoesPackageExist(KoopSkyline::FView::Package()))
            Features&=~uint32(KoopLayers::SkylineData);
        if (bBaseOnly || !Shops.Ready()) Features&=~uint32(KoopLayers::ShopData);
        if (!bCinematic || bBaseOnly || !Windbreaks.Ready()) Features&=~uint32(KoopLayers::WindbreakData);
        if (!bCinematic || bBaseOnly || !Han.bReady) Features&=~uint32(KoopLayers::RiverData);
        uint32 Extra=KoopLayers::SupportedExt(Crowd.Ready,Crowd.HasFaces,Crowd.HasWalks,true);
        if (Catalog.Contains(TEXT("nature/lawn"))) MeadowMaterial.Reset(OptionalFinish(TEXT("meadow")));
        if (Catalog.Contains(TEXT("nature/lawn")) && Catalog.Contains(TEXT("nature/hill-grass")))
            TurfMaterial.Reset(OptionalFinish(TEXT("turf")));
        PaintMaterial.Reset(OptionalFinish(TEXT("vehicleTint")));
        BeaconMaterial.Reset(OptionalFinish(TEXT("beacon")));
        if (Catalog.Contains(TEXT("nature/wind-turbine"))) TurbineMaterial.Reset(OptionalFinish(TEXT("windTurbine")));
        if (!TurbineMaterial.IsValid()) Extra&=~uint32(KoopLayers::TurbineData);
        if (!MeadowMaterial.IsValid()) Extra&=~uint32(KoopLayers::MeadowData);
        if (!PaintMaterial.IsValid()) Extra&=~uint32(KoopLayers::VehicleTintData);
        if (!Secondary.Available()) Features&=~uint32(KoopLayers::SceneData);
        if (!bCinematic || !(Features&KoopLayers::SceneData) || !Catalog.Contains(FKoopHallLayer::Id()))
            Features&=~uint32(KoopLayers::HallData);
        if (!Catalog.Contains(TEXT("fixtures/bus-canopy")) || !Catalog.Contains(TEXT("fixtures/campus-led")))
            Features&=~uint32(KoopLayers::StreetData);
        OfferExtensions(Features,Extra);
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
        Sports.Pump(Owner,Folder,KoopLiveInternal::BuildVertex);
        Roster.Pump(Owner,Folder,KoopLiveInternal::BuildVertex);
    }

    void ClearTrays()
    {
        if (Trays.IsValid()) Trays->DestroyComponent();
        Trays.Reset();
        PendingTrays=TFuture<FIncoming>();
        Serving=0;
    }
    void ClearRoom()
    {
        ClearTrays();
        RetireTile(Room,ETileExit::Room);
        for (const auto& Bulb : Bulbs) if (Bulb.IsValid()) Bulb->DestroyComponent();
        Bulbs.Empty();
        Furniture = TFuture<FIncoming>();
        RoomSerial = 0;
        RoomLayout = {};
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
        Sports.Clear();
        Roster.Clear();
        Hall.Release();
        Hall.Exterior.Reset();
        // ReadPaint and Districts.Read run once per pack, before the
        // first session. Release the bindings and keep both catalogues.
        for (auto& Pair:VehiclePaint)
        {
            Pair.Value.Dynamic.Reset();
            Pair.Value.Load.Reset();
            Pair.Value.Last=FVector(-1,-1,-1);
        }
        Districts.ClearSession();
        Han.ClearSession();
        Pools.ClearSession();
        UnavailableArt.Empty();
        Shower.Clear();
        Meadow.Clear();
        MeadowInfo={};
        MeadowMaterial.Reset();
        Understory.Clear();
        TurfMaterial.Reset();
        PaintMaterial.Reset();
        bHideLawn=false;
        NightSky.Clear();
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
        StreetSlots = {};
        VisibleHeads.Reset();
        StreetPlan=KoopStreet::StreetLights{};
        ShopLights.Release();
        for (auto& Set : StreetProps)
        {
            for (auto& Part : Set) if (Part.IsValid()) Part->DestroyComponent();
            Set.Reset();
        }
        StreetStamp.Reset();
        Shops.Clear();
        Windbreaks.Clear();
        Onsong.Clear();
        SiteSeason={};
        FixtureWeather.Reset();
        DynamicHeads.Reset();
        for (auto& Spot : CarPool) if (Spot.IsValid()) Spot->DestroyComponent();
        CarPool.Empty();
        CarSlots = {};
        StreetAt = 0;
        for (auto& Pair : Loaded) Pair.Value.Dispose(ETileExit::Session);
        Loaded.Empty();
        Entrance.Reset();
        bPassage=bSheltered=bBlockO=false;
        for (auto& Pair : Actors)
            for (auto& Batch : Pair.Value.Batches) if (Batch.IsValid()) Batch->DestroyComponent();
        Actors.Empty();
        Materials.Empty();
        Skyline={};
        Clouds.Reset();
        Rainbow.Hide();
        Lunar.Reset();
        Stars.Hide();
        Tower={};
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
        Reads = {};
        FocusedAt = 0;
        bInside = false;
        bCutaway = false;
        Aim = {};
    }
    void Controls(AKoopController* Owner, double Now, bool bRelease)
    {
        if (!Session || bInspect) return;
        static const FKey Keys[] = { EKeys::W, EKeys::A, EKeys::S, EKeys::D, EKeys::LeftShift,
            EKeys::SpaceBar, EKeys::LeftControl, EKeys::F, EKeys::G, EKeys::E };
        uint32 Bits = 0;
        if (!bRelease) for (int32 I = 0; I < int32(UE_ARRAY_COUNT(Keys)); ++I)
            if (Owner->IsInputKeyDown(Keys[I])) Bits |= 1u << I;
        // Only send the new input bit after a live source has opted in.
        if (!bRelease && bCycleCamera && Owner->IsInputKeyDown(EKeys::C))
            Bits |= 1u << UE_ARRAY_COUNT(Keys);
        // Wait for the source to advertise a hall. Report only the
        // committed leaves, never a replacement tile still staging.
        if (bPassage)
        {
            const auto Active=Entrance.Pin();
            const bool bDown=Owner->IsInputKeyDown(EKeys::O);
            if (!bDown) bBlockO=false;
            if (Active && Active->Ready())
            {
                Bits|=1u<<12;
                if (bRelease || Owner->IsInputKeyDown(EKeys::LeftControl) ||
                    Owner->IsInputKeyDown(EKeys::RightControl) || Owner->IsInputKeyDown(EKeys::LeftAlt) ||
                    Owner->IsInputKeyDown(EKeys::RightAlt) || Owner->IsInputKeyDown(EKeys::LeftCommand) ||
                    Owner->IsInputKeyDown(EKeys::RightCommand)) bBlockO=bDown;
                if (bDown && !bBlockO) Bits|=1u<<11;
            }
            else bBlockO=bDown;
        }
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
            auto* Base=Kind==KoopLive::Surface::Water && bCinematic && !bBaseOnly ?
                Load(Legacy+KoopSurfaces::LakeKey()) : nullptr;
    const bool bVersioned=Id < int32(UE_ARRAY_COUNT(KoopSurfaces::Styles));
            if (!Base) Base=bVersioned && Kind!=KoopLive::Surface::Water && !LibraryRevision.IsEmpty() ?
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
                    if (Kind==KoopLive::Surface::Road)
                    {
                        RoadOrigin(Weak.Get());
                        if (bCinematic) Weak->SetScalarParameterValue(TEXT("RoadDetail"),1.f);
                    }
                    if (Kind==KoopLive::Surface::Water) LakeOrigin(Weak.Get());
                    if (Kind==KoopLive::Surface::Road || Kind==KoopLive::Surface::Terrain)
                        Exposure.Bind(Weak.Get());
                            if (bFacade) ApplyWindows(Weak.Get());
                }
            }
        }
        return Weak.Get();
    }
    void LakeOrigin(UMaterialInstanceDynamic* Mat) const
    {
        if (Mat) Mat->SetVectorParameterValue(TEXT("LakeOrigin"),
            FLinearColor(KoopLake::Shift(Centre.X),KoopLake::Shift(Centre.Y),0.f));
    }
    void RoadOrigin(UMaterialInstanceDynamic* Mat) const
    {
        if (Mat) Mat->SetVectorParameterValue(TEXT("RoadKilometres"),FLinearColor(float(Centre.X),float(Centre.Y),0.f));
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
            Han.Update(SitePhase,Night,Wet,Snow);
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
        const bool bSurfaceChanged = !FMath::IsNearlyEqual(Wet,InWet) || !FMath::IsNearlyEqual(RainRate,InRate) ||
            !FMath::IsNearlyEqual(Snow,InSnow);
        if ((Night>0)!=(InNight>0)) StreetAt=0;
        Night = InNight;
        Wet = InWet;
        Snow = InSnow;
        RainRate = InRate;
        if (bSurfaceChanged || (bNightChanged && SitePhase==3u)) Han.Update(SitePhase,Night,Wet,Snow);
        if (bSurfaceChanged && bCinematic && !bBaseOnly)
            for (const auto& Pair:Loaded)
                for (const auto& Light:Pair.Value.SiteLights) Light.SurfaceWeather(Wet,RainRate,Snow);
        if (bNightChanged && SitePhase==3u) ApplySiteLights();
        if (bSurfaceChanged && bCinematic)
            for (const auto& Surface:FixtureWeather) if (Surface.IsValid()) ApplyWeather(Surface.Get());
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
            Reads.Moved();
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
    bool Tour(AKoopController* Owner,const KoopScene::Hall& Request,const FVector& Eye);
    void Animate(AKoopController* Owner, const KoopLayers::Frame& Layers);
    void Interior(AKoopController* Owner, const KoopLive::Packet& Packet,
        const KoopLayers::RoomSections& Sections,uint32 Meal,bool Isolated)
    {
        const auto& State = Packet.Room;
        if (State.Serial != RoomSerial || bCutaway!=Isolated)
        {
            ClearRoom();
            bInside = State.Serial != 0;
            bCutaway = Isolated;
            StreetAt = 0;
            if (bInside || bCutaway) PoseWindow.Clear();
            if ((bInside || bCutaway) && !TileUpload.Registration.Parts.empty()) CancelUpload();
            if (Outer.Mesh.IsValid()) Outer.Mesh->SetVisibility(!bInside && !bCutaway);
            for (auto& Entry : Loaded)
            {
                Entry.Value.Signs.Show(!bInside && !bCutaway);
                if (Entry.Value.Mesh.IsValid()) Entry.Value.Mesh->SetVisibility(!bInside && !bCutaway,true);
                for (auto& Prop : Entry.Value.Props) if (Prop.IsValid()) Prop->SetVisibility(!bInside && !bCutaway);
                if (bInside || bCutaway) for (auto& Stand:Entry.Value.Stands) Stand.Pitch.Stop(SitePhase,Night);
                if ((bInside || bCutaway) && Entry.Value.Canopy) Entry.Value.Canopy->Clear();
            }
            if (!bInside) return;
            RoomSerial = State.Serial;
            RoomLayout = Sections;
            const FString Path = FPaths::Combine(Folder,FString::Printf(TEXT("Room_%u"),RoomSerial));
            const auto Tile = Centre;
            Furniture = Async(EAsyncExecution::ThreadPool,[Path,Tile]() { return ReadRegion(Path,Tile); });
        }
        if (Meal!=Serving)
        {
            if (!Meal) ClearTrays();
            else
            {
                // Keep the current bowls until the matching tray is ready.
                // Replacing the future drops stale replies, including after exit.
                Serving=Meal;
                const FString File=FPaths::Combine(Folder,FString::Printf(TEXT("Trays_%u"),Meal));
                const auto Tile=Centre;
                PendingTrays=Async(EAsyncExecution::ThreadPool,[File,Tile]() { return ReadRegion(File,Tile); });
            }
        }
        // Keep the latest mask even when the floor is still loading.
        if (Sections.Count==RoomLayout.Count && Sections.Visible!=RoomLayout.Visible)
        {
            if (Room.IsValid()) for (uint32 I=0; I<Sections.Count; ++I)
                if (Sections.Shows(I)!=RoomLayout.Shows(I)) Room->SetMeshSectionVisible(int32(I),Sections.Shows(I));
            RoomLayout=Sections;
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
        if (Now < StreetAt) return;
        CSV_SCOPED_TIMING_STAT(KOOP, StreetLights);
        CSV_SCOPED_TIMING_STAT(KoopWorld,Streets);
        StreetAt = Now + .075;
        const double StreetRange = double(StreetDistance.GetValueOnGameThread()) * 100.;
        const APawn* Viewer = Owner->GetPawn();
        VisibleHeads.Reset();
        const int32 ShopBudget=ShopLightCount.GetValueOnGameThread();
        if (Viewer && !bInside && !bCutaway && !bBaseOnly && Night>.24f && ShopBudget>0)
        {
            const FVector Eye=Viewer->GetActorLocation(),Forward=Viewer->GetActorForwardVector();
            auto& Plan=ShopLights.Selection;
            Plan.Begin(float(Eye.X),float(Eye.Y),float(Eye.Z),float(Forward.X),float(Forward.Y),
                Night,WindowRates[3],ShopBudget);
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
        if (!bInside && !bCutaway && (Night>0.f || Onsong.Strength>0.f) && StreetRange > 0. && FMath::IsFinite(StreetRange) && Viewer)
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
        // Preserve the profile's road and courtyard budgets while assigning
        // stable component slots and shadows from one player-relative pool.
        auto Queue=[&](const FStreetHead& Head,bool bEligible)
        {
            const FVector& P=Head.Centre;
            auto Key=KoopLocalLights::StreetKey(P.X,P.Y,P.Z,Centre.X,Centre.Y,KoopLocalLights::Fixture::Road);
            Key[3]=Head.bOnsong ? -1 : int32(Head.Type);
            StreetSlots.Add(Key,FVector::DistSquared(P,LightFocus),VisibleHeads.Add(Head),bEligible);
        };
        StreetPlan.Present(bCinematic,Night,
            [&](int32,const KoopStreet::Emitter& Head,float Gain,bool bShadows,bool)
            {
                Queue(FStreetHead{FVector(Head.North,Head.East,Head.Up),Head.Type,Gain,Head.Spread,Head.Yaw},bShadows);
            },[](int32){});
        // Northern bulbs carry their own scheduled gain, including at dusk.
        if (Onsong.Strength>0.f && Viewer && !bInside && !bCutaway && StreetRange>0. && FMath::IsFinite(StreetRange))
        {
            for (const auto& Bulb:Onsong.Heads)
            {
                const double Distance=FVector::Distance(Bulb,Viewer->GetActorLocation());
                if (Distance>=StreetRange) continue;
                const float Gain=Onsong.Strength*(1.f-FMath::SmoothStep(.72f,1.f,float(Distance/StreetRange)));
                Queue(FStreetHead{Bulb,KoopStreet::Fitting::Mast,Gain,1.f,0.f,true},true);
            }
        }
        const int32 Limit = bCinematic ? FMath::Clamp(StreetShadowLimit.GetValueOnGameThread(),0,64) : 0;
        const auto& Rows = StreetSlots.Finish(Limit,KoopLocalLights::Streets,[this](int Slot)
        {
            if (StreetPool[Slot].IsValid()) StreetPool[Slot]->SetVisibility(false);
        });
        for (const auto& Row : Rows)
        {
            const auto& Head = VisibleHeads[Row.Source];
            if (!StreetPool.IsValidIndex(Row.Slot)) StreetPool.SetNum(Row.Slot+1);
            auto* Spot = StreetPool[Row.Slot].Get();
            if (!Spot)
            {
                Spot = NewObject<USpotLightComponent>(Owner);
                Owner->AddInstanceComponent(Spot);
                Spot->SetMobility(EComponentMobility::Movable);
                Spot->SetIntensityUnits(ELightUnits::Candelas);
                StreetPool[Row.Slot] = Spot;
            }
            // A slot may change fitting when an old emitter departs. Keep
            // the lens photometry and angle with the source on every reuse.
            const auto Beam=KoopStreet::Beam(Head.Type,Head.Spread);
            Spot->SetWorldRotation(FRotator(-90.f+KoopStreet::Tilt(Head.Type),Head.Yaw,0.f));
            Spot->SetInnerConeAngle(Head.bOnsong ? 28.f : Beam.Inner);
            Spot->SetOuterConeAngle(Head.bOnsong ? 64.f : Beam.Outer);
            Spot->SetSourceRadius(Beam.Aperture);
            Spot->SetSoftSourceRadius(Beam.Aperture*.55f);
            Spot->SetLightColor(Head.bOnsong ? FLinearColor(1.f,.78f,.5f) : FLinearColor(1.f,Beam.Green,Beam.Blue));
            Spot->SetAttenuationRadius(Beam.Radius);
            Spot->SetVolumetricScatteringIntensity(.38f);
            Spot->SetCastShadows(Row.Shadow);
            if (Spot->GetComponentLocation()!=Head.Centre) Spot->SetWorldLocation(Head.Centre);
            Spot->SetIntensity((Head.bOnsong ? 360.f : Beam.Candela)*Head.Gain);
            Spot->SetVisibility(!KoopStreet::IsEntry(Head.Type) || Row.Shadow);
            if (!Spot->IsRegistered()) Spot->RegisterComponent();
        }
    }
    bool HasStaging() const { return Upload.IsValid() || NextRegion<BatchReady.Num(); }
    bool Wanted(const FPendingRegion& Item) const
    {
        const auto* Previous=Loaded.Find(Item.Key);
        return Range.Offer(Centre.X,Centre.Y,Item.Key.X,Item.Key.Y,Item.Level,
                           Previous ? Previous->Level : KoopScenery::Empty);
    }
    void ReorderBatch()
    {
        // Consumed slots have already been moved into Upload. Keep only
        // decoded cells that could still improve the new neighbourhood.
        BatchReady.RemoveAll([this](const FIncoming& Item){return !Item || !Wanted(*Item);});
        NextRegion=0;
        const auto Rank=[this](const FIncoming& Item)
        {
            return KoopScenery::Range::Rank(Centre.X,Centre.Y,Item->Key.X,Item->Key.Y,Item->Level);
        };
        BatchReady.Sort([&](const FIncoming& A,const FIncoming& B){return Rank(A)<Rank(B);});
    }
    void RebaseStaging()
    {
        Reads.Moved();
        if (Upload.IsValid())
        {
            if (!Wanted(*Upload)) CancelUpload();
            else
            {
                // The unregistered terrain gets its offset at commit. Hidden
                // props created on earlier ticks must move with the new origin.
                TileUpload.Prepared.Move(FrameOffset(Upload->Key,Centre));
                ++TileUpload.Rebases;
            }
        }
        ReorderBatch();
    }
    void RequestBatch(AKoopController* Owner,double Now)
    {
        const bool bAhead=HasStaging();
        if (!Reads.CanRead(Now,Reading.IsValid(),bAhead,bCinematic && TileLookahead.GetValueOnGameThread()>0)) return;
        TMap<FIntPoint,int32> Resident;
        Resident.Reserve(Loaded.Num()+BatchReady.Num()+1);
        for (const auto& Pair : Loaded)
        {
            const bool bDefer=ReliefShift && Pair.Value.Level==KoopScenery::Vista &&
                ReliefShift->Touches(Pair.Key) && Range.Wants(Centre.X,Centre.Y,Pair.Key.X,Pair.Key.Y,KoopScenery::District) &&
                DistantRelief(Owner,Pair.Key,278.);
            Resident.Add(Pair.Key,bDefer?int32(KoopScenery::District):Pair.Value.Level);
        }
        const bool bShelter=bCinematic && !bBaseOnly && SkyOcclusion.GetValueOnGameThread()>0.f;
        // Pending data is already owned. Do not issue a second disk read
        // for a tile just because its scene objects are not yet visible.
        if (Upload) Resident.Add(Upload->Key,Upload->Level);
        for (int32 I=NextRegion; I<BatchReady.Num(); ++I)
            Resident.Add(BatchReady[I]->Key,BatchReady[I]->Level);
        Reads.Full=Range.Covered(Centre.X,Centre.Y,Resident.Num(),
            [&](int X,int Y){return Resident.FindRef(FIntPoint(X,Y));});
        if (Reads.Full) return;
        Reads.East=Centre.X;
        Reads.South=Centre.Y;
        CSV_CUSTOM_STAT(KOOP, ReadAhead, int32(bAhead), ECsvCustomStatOp::Set);
        Reading=Async(EAsyncExecution::ThreadPool,
            [Root=Folder,Origin=Centre,Limits=Range,Current=MoveTemp(Resident),Cuts=Channels,bAhead,bShelter]()
            {
                auto Batch=FindRegions(Root,Origin,Limits,Current,Cuts,bShelter);
                for (auto& Item : Batch) Item->bPrefetched=bAhead;
                return Batch;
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
        CSV_SCOPED_TIMING_STAT(KOOP, StreamTiles);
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
            // One upload per pass. Load the room first, then swap only
            // the small component containing the visible table settings.
            const bool bMeal=Room.IsValid();
            auto& Pending=bMeal ? PendingTrays : Furniture;
            if (!Pending.IsValid() || !Pending.IsReady()) return;
            const auto Data=Pending.Get();
            Pending=TFuture<FIncoming>();
            const auto Layout=bMeal ? KoopLayers::RoomSections{} : RoomLayout;
            if (!Data || Data->Key != Centre || uint32(Data->Data.Num())!=Layout.Count ||
                Data->Data.ContainsByPredicate([](const auto& Part){ return Part.Key!=KoopLive::Surface::Model; }))
            {
                if (bMeal)
                {
                    if (Trays.IsValid()) Trays->DestroyComponent();
                    Trays.Reset();
                }
                UE_LOG(LogTemp,Warning,TEXT("KOOP_LINK discarded invalid interior geometry"));
                return;
            }
            auto* Mesh = NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Mesh);
            Mesh->SetMobility(EComponentMobility::Movable);
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->SetCanEverAffectNavigation(false);
            auto* Finish=Surface(Owner,KoopLive::Surface::Model);
            for (int32 I=0; I<Data->Data.Num(); ++I)
            {
                auto& Part=Data->Data[I].Value;
                Part.bSectionVisible=Layout.Shows(uint32(I));
                Mesh->SetMaterial(I,Finish);
                Mesh->SetProcMeshSection(I,Part);
            }
            Mesh->RegisterComponent();
            if (bMeal)
            {
                if (Trays.IsValid()) Trays->DestroyComponent();
                Trays=Mesh;
            }
            else Room=Mesh;
            return;
        }
        if (!HasStaging() && Reading.IsValid() && Reading.IsReady())
        {
            BatchReady = Reading.Get();
            Reading = TFuture<FSceneryBatch>();
            NextRegion = 0;
            if (!Reads.Matches(Centre.X,Centre.Y)) ReorderBatch();
            Reads.Completed(Now,Centre.X,Centre.Y,BatchReady.IsEmpty());
        }
        if (HasStaging()) RequestBatch(Owner,Now);
        while (HasStaging())
        {
            if (!Upload.IsValid())
            {
                Upload=MoveTemp(BatchReady[NextRegion++]);
                // Join once before the regular tier prefetch and upload
                // cursor. Each tile owns its stretch at exactly one level.
                if (const auto* Local=Displays.Find(Upload->Key))
                    for (const auto& Site:*Local)
                        if (Upload->Level>=Site.VisibleFrom) Upload->Props.Add(Site);
            }
            const auto Key=Upload->Key;
            if (!Wanted(*Upload))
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
            // All props have picked the open or closed ground. Attach it
            // once, before registration can yield and then reveal the tile.
            // Neighbourhood sections may live on separate components.
            if (bComplete && !bStarted)
            {
                int32 NextSection=Staging->GetNumSections();
                for (const auto& Patch:Upload->Channels)
                {
                    const auto& Ground=Patch.bShowChannel ? Patch.Open : Patch.Closed;
                    if (Ground.ProcIndexBuffer.IsEmpty()) continue;
                    Staging->SetMaterial(NextSection,Surface(Owner,KoopLive::Surface::Terrain));
                    Staging->SetProcMeshSection(NextSection++,Ground);
                }
            }
            bool bStaged=false;
            const double Budget=StageBudget.GetValueOnGameThread();
            const auto* Previous=Loaded.Find(Key);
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
            for (const auto& Light : Entry.SiteLights)
            {
                Light.Apply(SitePhase,Night);
                Light.SurfaceWeather(Wet,RainRate,Snow);
            }
            for (const auto& Part : Entry.Outdoor) Yards.Attach(Part);
            Entry.Outdoor.Reset();
            if (Entry.Passage) Entrance=Entry.Passage;
            for (const auto& Lamp : Entry.LocalLamps) Lamp.Apply(Night);
            if (!bTransition)
            {
                for (auto& Prop : Entry.Props) if (Prop.IsValid()) Prop->SetVisibility(true);
                if (bRemovedEdge || (Entry.Ground.IsValid() && Entry.Ground->Fine)) JoinNeighbours(Key);
            }
            if (bCinematic && Entry.Level==KoopScenery::Streets)
            {
                const double End=FPlatformTime::Seconds();
                UE_LOG(LogTemp,Display,TEXT("KOOP_TILE readMs=%.3f stageMs=%.3f peakMs=%.3f ticks=%d groups=%d prefetched=%d rebases=%d geometry=%d"),
                    Upload->ReadSeconds*1000.,(End-TileUpload.Started)*1000.,
                    FMath::Max(TileUpload.MaxSlice,End-TickStart)*1000.,TileUpload.Ticks,Upload->Props.Num(),
                    Upload->bPrefetched ? 1 : 0,TileUpload.Rebases,Entry.Neighbourhoods.Num()+1);
            }
            TileUpload={};
            Upload.Reset();
            if (FPlatformTime::Seconds()>=Until) return;
        }
        if (FPlatformTime::Seconds()<Until) OuterRelief(Owner,Now);
        BatchReady.Reset();
        NextRegion=0;
        RequestBatch(Owner,Now);
    }
};

namespace KoopLiveInternal
{
// Resolve model IDs through the local editor bake only. No path originates
// in a frame or placement. Reject an incomplete tier as a single unit.
FInstanceList LiveBatches(AKoopController* Owner, FKoopLiveView& View, const FJsonLink& Group,
                          const FVector& Offset, TArray<FPartMotion>* Moving = nullptr, bool bOnlyArt=false,
                          const KoopLandmark::Schedule* Clock=nullptr,TArray<FSiteLight>* SiteLights=nullptr,
                          bool bStage=false,FKoopSeatLayer* Stand=nullptr,FKoopEaveLayer* Trim=nullptr,
                          TArray<FYardPart>* Outdoor=nullptr,int32 Layer=KoopScenery::Streets,
                          FJsonLink* Selected=nullptr,const KoopChannelTerrain::FPatch* Patch=nullptr,
                          KoopEntry::Mount* EntryLamp=nullptr)
{
    FInstanceList Result;
    if (!Group) return Result;
    const FString Id=Group->GetStringField(TEXT("id"));
    for (const auto& Value : Group->GetArrayField(TEXT("variants")))
    {
        const auto Variant = Value->AsObject();
        if (View.bBaseOnly && Variant->GetStringField(TEXT("tier")) != TEXT("base")) continue;
        if (!KoopSurfaces::AllowVariant(*Variant,View.bCinematic,Layer) ||
            !KoopChannelTerrain::Ready(*Variant,Patch)) continue;
        if (bOnlyArt && Variant->GetStringField(TEXT("tier"))==TEXT("base")) continue;
        const auto& Parts=Variant->GetArrayField(TEXT("parts"));
        const bool bSeats=!Parts.IsEmpty() && Parts.Last()->AsObject()->HasField(TEXT("seatPlan"));
        const bool bHall=bSeats && Group->GetStringField(TEXT("id"))==FKoopHallLayer::Id();
        if (bSeats && (!Stand || !View.bCinematic || !bStage || Parts.Num()<3)) continue;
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
            for (const auto& Part : Parts)
            {
                auto* Mesh = KoopSurfaces::LoadPart(*Part->AsObject(),
                    KoopSurfaces::SelectFinish(Outdoor && Variant->HasField(TEXT("yardFinish")),
                        View.bCinematic && !View.bBaseOnly,*Group,*Variant,*Part->AsObject(),Layer));
                if (!Mesh) break;
                Meshes.Add(Mesh);
            }
            if (Meshes.IsEmpty() || Meshes.Num() != Parts.Num()) continue;
        }
        // Test the entire attachment before constructing any components.
        // A stale bake must leave the existing base stadium playable.
        if (bSeats && (Meshes.Num()!=Parts.Num() ||
            !Stand->Open(Meshes.Last(),Parts.Last()->AsObject()->GetStringField(TEXT("seatPlan"))))) continue;
        const bool bPark=bSeats && Variant->HasField(TEXT("parkSeats"));
        const bool bPitch=bPark && Stand->Pitch.Read(*Variant,JsonVector);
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
            if (bSeats && I==Meshes.Num()-1) Stand->Bind(Batch);
            if (bSeats && KoopSurfaces::Fans(*Parts[I]->AsObject()))
            {
                FString Rows;
                Variant->TryGetStringField(TEXT("supporters"),Rows);
                Stand->Fans.Bind(Batch,Rows);
            }
            if (bSeats && !bHall && I==Meshes.Num()-2)
                Batch->SetCullDistances(0,Stand->Window.HasLods()?int32(KoopSeats::Leave*100):24000);
            FPartMotion Motion;
            // Isolated garden sheets use the same depth channel as the
            // map. Share its instance so a rebase or storm updates it once.
            const bool bPond=Parts.IsValidIndex(I) && KoopSurfaces::PondWater(*Parts[I]->AsObject());
            auto* Lake=bPond && View.bCinematic && !View.bBaseOnly ?
                View.Surface(Owner,KoopLive::Surface::Water) : nullptr;
            if (Lake)
            {
                Batch->SetCastShadow(false);
                Batch->SetMaterial(0,Lake);
            }
            else if (Parts.IsValidIndex(I) && Mesh->GetMaterial(0))
            {
                const auto Part = Parts[I]->AsObject();
                if (bPond || (Part->HasField(TEXT("han")) && Part->GetStringField(TEXT("sourceNode"))==TEXT("han-water")))
                    Batch->SetCastShadow(false);
                if (KoopSurfaces::ShopProfile(*Part))
                {
                    Batch->ComponentTags.Add(TEXT("ShopFinish"));
                    Batch->SetNumCustomDataFloats(9);
                    Batch->SetCastShadow(false);
                    Batch->SetCullDistances(0,9200);
                }
                if (KoopSurfaces::Windbreak(*Part))
                {
                    Batch->ComponentTags.Add(TEXT("Windbreak"));
                    Batch->SetNumCustomDataFloats(8);
                    Batch->SetCastShadow(false);
                    // The original game scales down to zero at 176 m.
                    // Keep a margin for the observer camera and roots.
                    Batch->SetCullDistances(0,21000);
                    Batch->SetBoundsScale(1.55f);
                }
                FString SurfaceName;
                if (bPark) Part->TryGetStringField(TEXT("sourceNode"),SurfaceName);
                const bool bField=bPitch && SurfaceName==TEXT("Grass and infield");
                if (bPitch && (bField || SurfaceName==TEXT("Terraces") || SurfaceName==TEXT("park-chair")))
                    Batch->SetLightingChannels(true,true,false);
                if (SurfaceName==TEXT("Backstop"))
                {
                    Batch->SetCastShadow(false);
                    Batch->SetCullDistances(0,17500);
                }
                if (SurfaceName==TEXT("Floodlights")) Batch->SetCastShadow(false);
                if (KoopSurfaces::PaperKind(*Part))
                {
                    Batch->SetCastShadow(false);
                    if (KoopLanterns::Plan(Mesh)) Batch->ComponentTags.Add(TEXT("PaperStrings"));
                }
                auto* Tile=View.Roofs && SiteLights ? View.Roofs->Resolve(*Variant,*Part) : nullptr;
                const bool bPool=KoopSurfaces::OutdoorPool(*Part);
                const auto Span=KoopSurfaces::Crossing(*Part);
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
                UMaterialInterface* Original=Tile ? Tile : Mesh->GetMaterial(0);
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
                auto* Mat = Span!=KoopSurfaces::EHan::None ?
                    View.Han.Bind(Span,Mesh->GetMaterial(0),Owner,View.bCinematic && !View.bBaseOnly,
                                  View.SitePhase,View.Night,View.Wet,View.Snow) :
                    Motion.bPasser ? View.Passers.Material.Get() : Shared && Shared->IsValid() ? Shared->Get() :
                    UMaterialInstanceDynamic::Create(Original,Owner);
                if (Shared)
                {
                    *Shared=Mat;
                    if (bWindTree) View.ApplyWind(Mat);
                    else View.ApplyWeather(Mat);
                }
                if (bPool && View.bCinematic && !View.bBaseOnly)
                    View.Pools.Bind(*Group,Mat);
                if (View.bCinematic && (bPool || bPond || Batch->ComponentHasTag(TEXT("ShopFinish")) ||
                    Batch->ComponentHasTag(TEXT("Windbreak"))))
                {
                    View.ApplyWeather(Mat);
                    View.FixtureWeather.Emplace(Mat);
                }
                if (const int32 Slot=KoopSurfaces::YardSlot(*Part))
                {
                    if (Slot<=4) Batch->ComponentTags.Add(TEXT("YardMotion"));
                    if (Slot==6) Batch->SetCastShadow(false);
                    if (Outdoor)
                    {
                        auto& Link=Outdoor->AddDefaulted_GetRef();
                        Link.Slot=Slot;
                        Link.Batch=Batch;
                        Link.Material=Mat;
                    }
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
                Site.bPanes=View.bCinematic && !View.bBaseOnly && KoopSurfaces::BindPanes(Mat,*Part);
                if (View.bCinematic && !View.bBaseOnly)
                {
                    const auto Finish=KoopSurfaces::InRange(KoopSurfaces::Relief(*Group,*Variant,*Part),Layer);
                    const FString Relief=KoopSurfaces::ReliefSuffix(Finish,*Part);
                    Site.bOutdoorFinish=!Relief.IsEmpty() && Mesh->GetName().EndsWith(Relief);
                    if (Site.bOutdoorFinish && Finish==KoopSurfaces::EFinish::Garden)
                    {
                        const FJsonLink* Garden=nullptr;
                        double Level=0;
                        if (Variant->TryGetObjectField(TEXT("garden"),Garden) && Garden &&
                            (*Garden)->TryGetNumberField(TEXT("level"),Level) && Level>0 && Level<4000)
                        {
                            Mat->SetScalarParameterValue(TEXT("GardenLevelCm"),float(Level*100.));
                        }
                    }
                    if (Part->HasField(TEXT("surveyPaint")))
                    {
                        KoopSurfaces::FSurveyPaint Surface;
                        Site.bOutdoorFinish=Surface.Read(*Part) &&
                            Surface.Kind!=KoopSurfaces::FSurveyPaint::EKind::Covered;
                        if (Part->HasField(TEXT("alpha"))) Batch->SetCastShadow(false);
                    }
                    if (KoopSurfaces::BridgeFace(*Part,TEXT("lining")) || KoopSurfaces::PalacePaving(*Part) ||
                        KoopSurfaces::Boxwood(*Part) || KoopSurfaces::GardenBronze(*Part))
                        Site.bOutdoorFinish=true;
                    Site.bRunoff=Site.bOutdoorFinish && Finish==KoopSurfaces::EFinish::JamsilCurtain;
                    if (Site.bOutdoorFinish && Finish==KoopSurfaces::EFinish::Namsan && Part->HasField(TEXT("towerLight")))
                        View.Tower.Bind(Mat);
                }
                if ((bPark || bHall) && View.bCinematic && !View.bBaseOnly && KoopSurfaces::Turf(*Part))
                {
                    // The dome uses artificial turf and never receives rain.
                    Mat->SetScalarParameterValue(TEXT("FieldFinish"),bHall ? 2.f : 1.f);
                    Site.bOutdoorFinish=bPark && !bHall;
                }
                const bool bLetters=KoopSurfaces::Lettering(*Part);
                const bool bCoating=bLetters && View.bCinematic && !View.bBaseOnly;
                const bool bSpray=KoopSurfaces::GardenSpray(*Part);
                if (bLetters || bSpray)
                {
                    // Only the solid fixtures cast a shadow. Thin jets
                    // and the lettering share the live night parameter.
                    Batch->SetCastShadow(false);
                    Mat->SetScalarParameterValue(TEXT("Night"),View.Night);
                    auto& Collection=bStage ? View.TileUpload.Prepared.LocalLamps : View.Lamps;
                    Collection.AddDefaulted_GetRef().Material=Mat;
                    if (bCoating) Mat->SetScalarParameterValue(TEXT("LetterDetail"),1.f);
                }
                if (SiteLights && (Tile || KoopSurfaces::YardProfile(*Part) || bCoating || bSpray))
                {
                    Site.Material=Mat;
                    Site.bWeatherOnly=true;
                    Site.SurfaceWeather(View.Wet,View.RainRate,View.Snow);
                    SiteLights->Add(Site);
                }
                else if (bEmission && Clock && Clock->Enabled && SiteLights && BindSiteLight(Part,*Clock,Glow,Site.Light))
                {
                    Site.Material=Mat;
                    if (bField && Part->HasField(TEXT("maps")))
                    {
                        Stand->Pitch.Field=Mat;
                        Stand->Pitch.Source=Site.Light;
                    }
                    Site.SurfaceWeather(View.Wet,View.RainRate,View.Snow);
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
                    const bool bSelfLit = bHall || (Part->HasField(TEXT("powered")) && Part->GetBoolField(TEXT("powered")));
                    Mat->SetScalarParameterValue(TEXT("Night"),bSelfLit ? 1.f : View.Night);
                    if (!bSelfLit && bOnlyArt)
                    {
                        Motion.ServiceLight=Mat;
                        Motion.Lens={float(Glow.X),float(Glow.Y),float(Glow.Z)};
                        Mat->SetScalarParameterValue(TEXT("Night"),1.f);
                    }
                    else if (!bSelfLit && View.Onsong.Group==Group) View.Onsong.Lenses.Emplace(Mat);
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
                if (Site.bOutdoorFinish && SiteLights && !Site.Material.IsValid())
                {
                    Site.Material=Mat;
                    Site.bWeatherOnly=true;
                    Site.SurfaceWeather(View.Wet,View.RainRate,View.Snow);
                    SiteLights->Add(Site);
                }
                Batch->SetMaterial(0,Mat);
                if (const uint32 SiteBit=KoopSurfaces::SeasonBit(*Part))
                    View.SiteSeason.Bind(Batch,Mat,SiteBit);
                if (Trim && View.Roofs)
                    Trim->Bind(Owner,Batch,KoopEaveAsset::Package(*View.Roofs,*Variant,*Part),Offset,bStage);
            }
            Batch->SetWorldLocation(Offset);
            if (bStage) Batch->SetVisibility(false);
            Batch->RegisterComponent();
            Result.Add(Batch);
            if (Moving) Moving->Add(Motion);
        }
        if (Selected && !Result.IsEmpty()) *Selected=Variant;
        break;
    }
    return Result;
}
}

bool FKoopLiveView::Tour(AKoopController* Owner,const KoopScene::Hall& Request,const FVector& Eye)
{
    if (!bCinematic || bBaseOnly) return false;
    if (!Request.Id)
    {
        if (!Hall.Parts.IsEmpty()) Hall.Leave();
        if (!Hall.Near(Eye))
        {
            if (Hall.Pending || Hall.bFailed) Hall.Release();
            return false;
        }
    }
    if (Hall.bFailed) return false;
    const auto Group=Catalog.FindRef(FKoopHallLayer::Id());
    if (!Group) return false;
    const auto& Tiers=Group->GetArrayField(TEXT("variants"));
    if (Tiers.Num()!=2) return false;
    const auto Tier=Tiers[0]->AsObject();
    if (!Hall.Ready(Tier) || !Request.Id) return false;
    const FVector Origin=LivePoint(Request.Origin);
    if (Hall.Parts.IsEmpty())
    {
        // Acquire the complete tier first. Do not close the city around
        // a camera with no ground or show stale seats after an update.
        Hall.Origin=Origin;
        Hall.Parts=LiveBatches(Owner,*this,Group,Origin,nullptr,true,nullptr,nullptr,true,&Hall.Stand);
        const TArray<TSharedPtr<FJsonValue>>* Lights=nullptr;
        if (Hall.Stand.Chairs.IsValid() && Hall.Stand.Window.Count()==Request.Seats &&
            Tier->TryGetArrayField(TEXT("floods"),Lights) && Lights->Num()==8)
        {
            for (const auto& Row:*Lights)
            {
                FKoopHallLayer::FBank Bank;
                if (!JsonVector(Row->AsObject(),TEXT("at"),Bank.At) ||
                    !JsonVector(Row->AsObject(),TEXT("aim"),Bank.Direction) ||
                    Bank.At.GetAbsMax()>20000. || Bank.At.Z<=0 || Bank.Direction.Z>=0 ||
                    !FMath::IsNearlyEqual(Bank.Direction.SizeSquared(),1.,.001)) break;
                Hall.Banks.Add(Bank);
            }
        }
        if (Hall.Banks.Num()!=8)
        {
            Hall.Leave();
            Hall.bFailed=true;
            return false;
        }
        for (auto& Part:Hall.Parts)
        {
            if (Part!=Hall.Stand.Chairs) Part->AddInstance(FTransform::Identity);
            Part->SetVisibility(true);
        }
        Hall.Stand.Site=FTransform::Identity;
        Hall.Illuminate(Owner,Request.Ambient);
    }
    else Hall.Place(Origin);
    Hall.Stand.Draw(Eye);
    return true;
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
        if (Package.IsEmpty()) return;
        FSoftObjectPath Path(Package+TEXT(".")+FPaths::GetCleanFilename(Package));
        auto* Found=Path.ResolveObject();
        if (!Found) Paths.Add(MoveTemp(Path));
#if WITH_EDITOR
        else TileUpload.Observe(Found);
#endif
    };
    auto IncludeGroup=[&](const FJsonLink& Group,int32 Instances,const KoopChannelTerrain::FPatch* Patch) -> FJsonLink
    {
        if (!Group) return {};
        for (const auto& Value : Group->GetArrayField(TEXT("variants")))
        {
            const auto Variant=Value->AsObject();
            if (bBaseOnly && Variant->GetStringField(TEXT("tier"))!=TEXT("base")) continue;
            if (!KoopSurfaces::AllowVariant(*Variant,bCinematic,Upload->Level) ||
                !KoopChannelTerrain::Ready(*Variant,Patch)) continue;
            const auto& Parts=Variant->GetArrayField(TEXT("parts"));
            if (!Parts.IsEmpty() && Parts.Last()->AsObject()->HasField(TEXT("seatPlan")) &&
                (!bCinematic || Instances!=1)) continue;
            FString Package;
            if (Variant->TryGetStringField(TEXT("package"),Package))
            {
                if (!Package.StartsWith(TEXT("/Game/KOOP/Art/"))) continue;
                Include(Package);
            }
            else for (const auto& Part : Parts)
            {
                Include(KoopSurfaces::PartPackage(*Part->AsObject(),
                    KoopSurfaces::SelectFinish(Instances==1 && Variant->HasField(TEXT("yardFinish")),
                        bCinematic && !bBaseOnly,*Group,*Variant,*Part->AsObject(),Upload->Level)));
                if (Roofs)
                {
                    Include(Roofs->Package(*Variant,*Part->AsObject()));
                    const FString Trim=KoopEaveAsset::Package(*Roofs,*Variant,*Part->AsObject());
                    if (!Trim.IsEmpty() && FPackageName::DoesPackageExist(Trim)) Include(Trim);
                }
            }
            return Variant;
        }
        return {};
    };
    auto IncludeForest=[&](const FString& Id,int32 Instances)
    {
        if (bBaseOnly || ForestLod.GetValueOnGameThread()<=0) return;
        IncludeGroup(Catalog.FindRef(Id+TEXT("-block")),Instances,nullptr);
        IncludeGroup(Catalog.FindRef(Id+TEXT("-far")),Instances,nullptr);
    };
    for (const auto& Set : Upload->Props)
    {
        if (bBaseOnly && Set.Asset.StartsWith(TEXT("nature/"))) continue;
        if (Set.River)
        {
            const FString Path=Han.Shows.Package(Set.River->bJets);
            if (FPackageName::DoesPackageExist(Path)) Include(Path);
            continue;
        }
        const auto Group=Catalog.FindRef(Set.Asset);
        if (!Group) continue;
        if (Set.Lamps && !bBaseOnly && FPackageName::DoesPackageExist(KoopSkyline::FView::Package()))
            Include(KoopSkyline::FView::Package());
        const auto* Patch=Set.Transforms.Num()==1 && !Set.bTree ? Upload->PatchFor(Set.Asset) : nullptr;
        const FJsonLink Candidate=IncludeGroup(Group,Set.Transforms.Num(),Patch);
        if (Set.bTree) IncludeForest(Set.Asset,Set.Transforms.Num());
        if (!Set.bTree && Set.Transforms.Num()==1)
            VisitPalaceTrees(Candidate,[&](int32 Kind,const FTreeRows& Rows)
            {
                IncludeGroup(Catalog.FindRef(TreeIDs[Kind]),Rows.Num(),nullptr);
                IncludeForest(TreeIDs[Kind],Rows.Num());
            });
    }
    if (!Paths.IsEmpty())
        TileUpload.Art=UAssetManager::GetStreamableManager().RequestAsyncLoad(Paths.Array());
}

void FKoopLiveView::StageGroup(AKoopController* Owner,const FSiteInstances& Set,FVector Offset)
{
    CSV_SCOPED_TIMING_STAT(KoopWorld,Props);
    if (bBaseOnly && Set.Asset.StartsWith(TEXT("nature/"))) return;
    if (Set.River)
    {
        if (bCinematic && !bBaseOnly && Staging.IsValid())
            Han.Shows.Stage(Owner,*Staging.Get(),*Set.River);
        return;
    }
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
    FKoopSeatLayer Stand;
    FKoopEaveLayer Trim;
    const bool bSingle=Set.Transforms.Num()==1;
    FJsonLink Selected;
    auto* Patch=bSingle && !Set.bTree ? Upload->PatchFor(Set.Asset) : nullptr;
    auto Batches=LiveBatches(Owner,*this,Catalog.FindRef(Set.Asset),Offset,nullptr,false,
                             &Set.Clock,&Prepared.SiteLights,true,bSingle ? &Stand : nullptr,bSingle ? &Trim : nullptr,
                             bSingle ? &Prepared.Outdoor : nullptr,Upload->Level,
                             bSingle && !Set.bTree ? &Selected : nullptr,Patch,bEntry ? &Mount : nullptr);
    if (Patch && Selected)
    {
        const auto* Area=KoopChannelTerrain::Grounds(*Selected);
        Patch->bShowChannel=Area && Area->HasField(TEXT("cut"));
    }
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
    if (bSingle && bCinematic && !bBaseOnly && Set.Lamps && !Batches.IsEmpty() && Staging.IsValid())
        Skyline.Stage(Owner,*Staging.Get(),*Set.Lamps);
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
        if (B==Stand.Chairs || B->ComponentHasTag(TEXT("StadiumFans")) || B->ComponentHasTag(TEXT("YardMotion"))) continue;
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
        if (bSingle && bCinematic && !bBaseOnly && B->ComponentHasTag(TEXT("PaperStrings")) && !Prepared.Canopy)
        {
            const auto* Lamp=Prepared.SiteLights.FindByPredicate([&](const FSiteLight& Item)
            {
                return !Item.bWeatherOnly && Item.Material.IsValid() && Item.Material.Get()==B->GetMaterial(0);
            });
            if (Lamp)
            {
                Prepared.Canopy=MakeShared<FKoopCanopyLight>();
                Prepared.Canopy->Anchor=B.Get();
                Prepared.Canopy->Site=Set.Transforms[0];
                Prepared.Canopy->Source=Lamp->Light;
            }
        }
        KoopLanterns::Place(Owner,B.Get(),Set.Transforms,true,[&](UInstancedStaticMeshComponent* String)
        {
            Prepared.Props.Emplace(String);
        });
    }
    if (Stand.Chairs.IsValid())
    {
        Stand.Site=Set.Transforms[0];
        Prepared.Stands.Add(MoveTemp(Stand));
    }
    if (Trim.Caps.IsValid())
    {
        Trim.Site=Set.Transforms[0];
        Prepared.Props.Add(Trim.Caps);
        Prepared.Eaves.Add(MoveTemp(Trim));
    }
    if (bCinematic && !bBaseOnly && Set.Asset==TEXT("models/heroes/gocheok-dome") && !Batches.IsEmpty())
        Hall.Exterior=Batches[0];
    if (Selected && bSingle && bCinematic && !bBaseOnly && Set.Asset==FKoopPassageLayer::Id())
    {
        auto Door=MakeShared<FKoopPassageLayer>();
        if (Door->Read(*Selected,Batches,Set.Transforms[0])) Prepared.Passage=Door;
    }
    if (Set.bTree && !Batches.IsEmpty()) Prepared.FixedTrees+=Set.Transforms.Num();
    if (Set.Asset==TEXT("nature/lawn")) Prepared.Lawn.Append(Batches);
    Prepared.Props.Append(Batches);
    // Only plant for a fully loaded detail variant. The rows are cell
    // transforms, independent of the palace rotation. Keep the trees in
    // this upload so cancellation or fallback never leaves orphan props.
    if (Selected && bCinematic && !bBaseOnly)
        VisitPalaceTrees(Selected,[&](int32 Kind,const FTreeRows& Rows)
        {
            FSiteInstances Trees;
            Trees.Asset=TreeIDs[Kind];
            // The garden and its two northern pines share one lifetime,
            // even when the terrain cell just across the edge is unloaded.
            const bool bGarden=Kind==0 && Set.Asset==TEXT("models/procedural/seokjojeon");
            if (ReadGardenTrees(Rows,Trees,bGarden?800.:0.)) StageGroup(Owner,Trees,Offset);
        });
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
    int32 RemainingLamps=KoopSkyline::TileLimit;
    for (const auto& Item : *Items)
    {
        if (Item->Type != EJson::Object) continue;
        const auto Row = Item->AsObject();
        FString ID;
        double Angle;
        FVector Location, Scale;
        if (!Row->TryGetStringField(TEXT("asset"),ID) || ID.IsEmpty() || ID.StartsWith(TEXT("exhibits/")) ||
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
            if (Clock.Enabled && Row->HasField(TEXT("skyline")))
                Destination.Props[Index].Lamps=KoopSkyline::Geometry(*Row,Location,RemainingLamps);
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

void FKoopLiveView::Headlights(AKoopController* Owner,TArrayView<const FVehicleLights> Cars)
{
    CSV_SCOPED_TIMING_STAT(KOOP, VehicleLights);
    using KoopLocalLights::Vehicle;
    const int32 Limit = bCinematic ? FMath::Clamp(TrafficShadowLimit.GetValueOnGameThread(),0,16) : 0;
    const bool bDriverShadows = DriverShadows.GetValueOnGameThread() != 0;
    auto Hide = [this](int Slot)
    {
        if (CarPool.IsValidIndex(Slot) && CarPool[Slot].IsValid()) CarPool[Slot]->SetVisibility(false);
    };
    const auto& Rows = CarSlots.Finish(Limit,KoopLocalLights::Traffic,[&](int Group)
    {
        for (int I=0; I<Vehicle::Count; ++I) Hide(Group*Vehicle::Count+I);
    });
    for (const auto& Row : Rows)
    {
        const auto& Car = Cars[Row.Source];
        const bool bShadow = Row.Id == 0 ? bDriverShadows : Row.Shadow;
        for (int I=0; I<Vehicle::Count; ++I)
        {
            const int32 Slot = Row.Slot*Vehicle::Count + I;
            const auto& Output = Car.Output.Lights[I];
            if (!Output.On()) { Hide(Slot); continue; }
            const bool bHead = Vehicle::Head(I);
            const int Side = Vehicle::Side(I);
            if (!CarPool.IsValidIndex(Slot)) CarPool.SetNum(Slot+1);
            auto* Spot = CarPool[Slot].Get();
            if (!Spot)
            {
                Spot = NewObject<USpotLightComponent>(Owner);
                Owner->AddInstanceComponent(Spot);
                Spot->SetMobility(EComponentMobility::Movable);
                Spot->SetIntensityUnits(ELightUnits::Candelas);
                Spot->SetSourceRadius(6.f);
                Spot->SetAttenuationRadius(bHead ? 3800.f : 430.f);
                Spot->SetInnerConeAngle(bHead ? 9.f : 24.f);
                Spot->SetOuterConeAngle(bHead ? 22.f : 58.f);
                // Fast moving lights leave trails in temporally filtered fog.
                if (bCinematic) Spot->SetVolumetricScatteringIntensity(0.f);
                CarPool[Slot] = Spot;
            }
            // Original model +Z is UE -X. Steering, pitch and roll already
            // come from the game, including the driver's reversed model axis.
            const FVector& Lens = bHead ? Car.Rig->Head : Car.Rig->Tail;
            const FVector At = Car.Pose.TransformPosition(FVector(Lens.X,Side*Lens.Y,Lens.Z));
            const FVector LampAim = bHead ? FVector(-1.,Side*.045,-.105) : FVector(1.,Side*.24,-.26);
            const FVector Direction = Car.Pose.TransformVectorNoScale(LampAim).GetSafeNormal();
            Spot->SetWorldLocationAndRotation(At+Direction*6.,Direction.Rotation());
            Spot->SetCastShadows(bHead && bShadow);
            Spot->SetLightColor(bHead ? FLinearColor(.82f,.9f,1.f) :
                Output.Amber ? FLinearColor(1.f,.29f,.018f) : FLinearColor(1.f,.012f,.006f));
            Spot->SetIntensity(Output.Intensity);
            Spot->SetVisibility(true);
            if (!Spot->IsRegistered()) Spot->RegisterComponent();
        }
    }
}

void FKoopLiveView::Animate(AKoopController* Owner, const KoopLayers::Frame& Layers)
{
    CSV_SCOPED_TIMING_STAT(KOOP, ApplyActors);
    CSV_SCOPED_TIMING_STAT(KoopWorld,Animate);
    const auto& Packet=Layers.Base;
    // Local copy only. Never move the packet, the camera or the
    // network actor onto the individual stones of a visual tier.
    auto F = Packet.State;
    TArray<FVehicleLights,TInlineAllocator<24>> Cars;
    TMap<FString,TArray<float>> Parked;
    TMap<FString,TArray<float>> PaintData;
    uint32 TintIndex=0;
    const bool bPaint=VehicleTint.GetValueOnGameThread()>0;
    const double Reach = double(CarDistance.GetValueOnGameThread())*100.;
    const FVector Eye = LivePoint(F.View.Eye);
    auto Add = [&](const FString& ID, const KoopLive::Position& P, float Angle, float Scale,
                   float Pitch, float Roll, const KoopLive::Actor* Car = nullptr, bool bDriver = false)
    {
        if (!Catalog.Contains(ID)) return;
        auto& Next = Actors.FindOrAdd(ID).Pending;
        const auto& Pose = Next.Bodies.Emplace_GetRef(FRotator(Pitch,Angle,Roll),LivePoint(P),FVector(Scale));
        if (Car) Next.Axles.Emplace(Car->Steer,Car->Spin);
        else if (bDriver && F.HasWheels) Next.Axles.Emplace(F.Steer,F.Spin);
        // The frame validator reserves zero. It belongs to the player here.
        if (bInside || bCutaway || (!Car && !bDriver)) return;
        const auto* Rig = Optics.Find(ID);
        if (!Rig) return;
        const double Distance = FVector::Dist(Eye,Pose.GetLocation());
        if (!bDriver && (!(Distance < Reach) || !FMath::IsFinite(Reach))) return;
        const float Fade = bDriver ? 1.f : 1.f-FMath::SmoothStep(.66f,1.f,float(Distance/Reach));
        const auto Output = KoopLocalLights::Project(Night,F.Weather,bDriver ? F.Brake : 0.f,Car ? Car->Signal : 0,
                                                     Fade*Rig->Power,Rig->Head.Y,Rig->Tail.Y);
        if (!Output.Visible()) return;
        const int32 Index = Cars.Add(FVehicleLights{Pose,Rig,Output});
        CarSlots.Add(Car ? Car->Id : 0,FVector::DistSquared(Pose.GetLocation(),LightFocus),Index,!bDriver && Output.Headlights());
    };
    const auto PlayerFlags=Layers.Secondary.Options | Layers.Viewer;
    const bool bHidden=WalkBoom.Hidden || (PlayerFlags&KoopScene::Hidden)!=0 ||
        (Layers.Entry.Flags&KoopLayers::Passage::Eye)!=0;
    const bool bSeated=(PlayerFlags&KoopScene::Seated)!=0;
    if (bPassage && F.Mode==1 && !bHidden && !bSeated && (Layers.Entry.Flags&KoopLayers::Passage::Prompt))
    {
        if (const auto Active=Entrance.Pin())
            F.Player.Z+=float(Active->Lift(LivePoint(F.Player)));
    }
    if (bHidden || bSeated) Outfit.Visible(false);
    const bool bFitted=!bHidden && !bSeated && !(bBaseOnly && Survey.Count) &&
        Outfit.Apply(Owner,PeopleFolder(),F,nullptr,Survey.Count>0);
    if (F.Mode == 2)
    {
        const auto R = KoopLive::DrivenMesh(F);
        FString ID = FString(TEXT("fleet/")) + UTF8_TO_TCHAR(F.Model);
        // Retain the host truck in an older local art pack.
        if (ID==TEXT("fleet/truck_1t_sanitation") && !Catalog.Contains(ID))
            ID=TEXT("fleet/truck_1t");
        Add(ID,F.Player,R.Yaw,1,R.Pitch,R.Roll,nullptr,true);
    }
    else if (F.Mode == 3 && Layers.HasPose && !bFitted && !bHidden)
    {
        // Turned round the waist, swaying, or down on one knee.
        const auto& P = Layers.Posed;
        const FString ID = FString(TEXT("crowd/")) + UTF8_TO_TCHAR(F.Model);
        if (Catalog.Contains(ID))
            Actors.FindOrAdd(ID).Pending.Bodies.Emplace(FQuat(P.Body[0],P.Body[1],P.Body[2],P.Body[3]),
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
    if (!Crowd.Phones.Instances.IsEmpty())
        Actors.FindOrAdd(TEXT("handheld/phone")).Pending.Bodies.Append(Crowd.Phones.Instances);
    Passers.Begin(Layers,Crowd);
    if (Passers.Material.IsValid() && F.Mode!=2 && !bFitted && !bHidden)
    {
        const FString PlayerKey=FString(TEXT("crowd/"))+UTF8_TO_TCHAR(F.Model);
        if (const auto* Avatar=Actors.Find(PlayerKey); Avatar && !Avatar->Pending.Bodies.IsEmpty())
            PaintData.FindOrAdd(PlayerKey).AddZeroed(Avatar->Pending.Bodies.Num()*KoopPassers::Stride);
    }
    if (Survey.Count)
        UE_LOG(LogTemp,Display,TEXT("KOOP_PEOPLE %d outfit=%d rigs=%d faces=%d posed=%d motions=%u"),
            Survey.Index,int32(bFitted),int32(Crowd.Ready),int32(Crowd.HasFaces),Crowd.Shown.Num(),Layers.Count);
    for (uint32 I = 0; I < F.Count; ++I)
    {
        if (Crowd.Shown.Contains(I)) continue;
        const auto A = Packet.At(I);
        const FString Key = FString(A.Type == 1 ? TEXT("crowd/") : TEXT("traffic/")) + UTF8_TO_TCHAR(A.Model);
        Add(Key,A.At,A.Yaw,A.Scale,A.Pitch,A.Roll,A.Type == 2 ? &A : nullptr);
        if (A.Type==1 && Passers.Material.IsValid()) Passers.Append(PaintData.FindOrAdd(Key),I,A);
        if (A.Type == 2)
        {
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
    Headlights(Owner,MakeArrayView(Cars));
    TMap<FString,KoopTransport::Paint> ServicePaint;
    if (!bBaseOnly && !bInside && Layers.Transport.Count)
    {
        Transport.Update(Owner,Folder,Layers.Transport,Surface(Owner,KoopLive::Surface::Model),
            [&](const KoopTransport::Paint& Info,uint32 Kind) { return PaintVehicle(Owner,Info,Kind); },
            KoopLiveInternal::BuildVertex,[&](const FString& Key,const FTransform& Pose,const KoopTransport::Paint& Paint)
            {
                const FString* ID=TransportArt.Find(Key);
                if (!ID || UnavailableArt.Contains(*ID)) return false;
                auto& Model=Actors.FindOrAdd(*ID);
                if (Model.Batches.IsEmpty())
                {
                    Model.Parts.Reset();
                    Model.Batches=LiveBatches(Owner,*this,Catalog.FindRef(*ID),FVector::ZeroVector,&Model.Parts,true);
                    if (Model.Batches.IsEmpty()) { UnavailableArt.Add(*ID); return false; }
                }
                if (const auto* Found=ServicePaint.Find(*ID))
                {
                    if (!Found->SameLight(Paint)) return false;
                }
                else ServicePaint.Add(*ID,Paint);
                Model.Pending.Bodies.Add(Pose);
                return true;
            });
    }
    else Transport.Clear();
    const bool bReuse = ReuseActorPoses.GetValueOnGameThread() != 0;
    [[maybe_unused]] int32 Submitted = 0, Reused = 0;
    TArray<FTransform> Posed;
    for (auto& Pair : Actors)
    {
        auto& Model = Pair.Value;
        const auto& Bodies = Model.Pending.Bodies;
        if (Bodies.IsEmpty()) { Model.Hide(); continue; }
        auto& Batches = Model.Batches;
        auto& Parts = Model.Parts;
        if (Batches.IsEmpty())
        {
            Parts.Reset();
            PoseWindow.Observe(Pair.Key);
            Batches = LiveBatches(Owner,*this,Catalog.FindRef(Pair.Key),FVector::ZeroVector,&Parts);
            Model.bUploaded = false;
        }
        const auto* Paint = ServicePaint.Find(Pair.Key);
        const auto* Angles = Model.Pending.Wheels();
        const auto& LastDraw = Model.Previous;
        const auto Changed = bReuse && Model.bUploaded ? KoopActorUpdates::Compare(
            LastDraw.Bodies.Num(), LastDraw.Bodies.GetData(), LastDraw.Wheels(),
            Bodies.Num(), Bodies.GetData(), Angles) : KoopActorUpdates::Changes{true,true,true};
        bool bReady = !Batches.IsEmpty();
        const auto* Unpowered = Parked.Find(Pair.Key);
        const auto* Colours = PaintData.Find(Pair.Key);
        for (int32 I=0; I<Batches.Num(); ++I)
        {
            auto* B = Batches[I].Get();
            if (!B || !Parts.IsValidIndex(I)) { bReady = false; continue; }
            const auto& M = Parts[I];
            // A stopped car can brake or change lights without moving.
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
            const bool bFlightPart = M.bShoulder || M.bHip || M.bJet;
            const bool bSameCount = B->GetInstanceCount() == Bodies.Num();
            // Lights, paint and facial motion can all change on a stationary instance.
            // Reuse only its transforms. Keep per-instance data current in either branch.
            if (bSameCount && !Changed.Upload(bFlightPart,M.bSteer,M.bSpin))
                ++Reused;
            else
            {
                ++Submitted;
                const TArray<FTransform>* Draw = &Bodies;
                if (bFlightPart && F.Mode == 3)
                {
                    Posed.Reset(Bodies.Num());
                    const FTransform PartPose = M.Flight(Layers);
                    for (const auto& Body : Bodies) Posed.Add(PartPose*Body);
                    Draw = &Posed;
                }
                else if ((M.bSpin || M.bSteer) && Angles)
                {
                    Posed.Reset(Bodies.Num());
                    for (int32 J=0; J<Bodies.Num(); ++J)
                        Posed.Add(M.Local(Angles[J].X,Angles[J].Y)*Bodies[J]);
                    Draw = &Posed;
                }
                if (bSameCount)
                {
                    if (!B->BatchUpdateInstancesTransforms(0,*Draw,false,true,true)) bReady = false;
                }
                else
                {
                    B->ClearInstances();
                    B->AddInstances(*Draw,false,false,false);
                    if (B->GetInstanceCount() != Draw->Num()) bReady = false;
                }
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
        Model.Commit(bReady);
    }
    CSV_CUSTOM_STAT(KOOP, ActorBatchWrites, Submitted, ECsvCustomStatOp::Set);
    CSV_CUSTOM_STAT(KOOP, ActorBatchReuses, Reused, ECsvCustomStatOp::Set);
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
    if (bCinematic && !Live->bBaseOnly && Giwa && Giwa->Donor) Live->Roofs=Giwa;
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
    if (Document->HasField(TEXT("river")) && !Live->Han.Read(Document))
        UE_LOG(LogTemp,Warning,TEXT("KO-OP: Invalid Han lighting, using unlit spans"));
    if (Live->Han.bReady && Live->bCinematic && !Live->bBaseOnly)
    {
        const auto& River=Document->GetObjectField(TEXT("river"));
        if (River->HasField(TEXT("shows")))
        {
            TArray<TSharedPtr<KoopHanShow::FPatch>> Sections;
            if (Live->Han.Shows.Read(*River,Sections))
            {
                for (const auto& Strip:Sections)
                {
                    auto& Set=Live->Displays.FindOrAdd(Strip->Tile).AddDefaulted_GetRef();
                    Set.VisibleFrom=Strip->bJets ? KoopScenery::District : KoopScenery::Vista;
                    Set.River=Strip;
                }
            }
            else UE_LOG(LogTemp,Warning,TEXT("KO-OP: Invalid Han lamp or nozzle strips, keeping the crossings"));
        }
    }
    if (!Live->Districts.Read(Document)) Live->Districts.Reset();
    for (const auto& V : Document->GetArrayField(TEXT("groups")))
    {
        const auto G = V->AsObject();
        if (G->GetStringField(TEXT("category")) != TEXT("map"))
            Live->Catalog.Add(G->GetStringField(TEXT("id")),G);
        if (G->HasField(TEXT("pool")) && G->GetStringField(TEXT("id")).StartsWith(TEXT("exhibits/hangang-pool-")))
            Live->Pools.bAvailable=true;
        if (bCinematic && !Live->bBaseOnly &&
            G->GetStringField(TEXT("id")).StartsWith(TEXT("models/heroes/")))
            for (const auto& Item:G->GetArrayField(TEXT("variants")))
            {
                const auto& Variant=*Item->AsObject();
                if (Variant.HasField(TEXT("palaceSurvey")) && KoopSurfaces::AllowVariant(Variant,bCinematic))
                    KoopChannelTerrain::Register(Live->Channels,G->GetStringField(TEXT("id")),Variant);
            }
        Live->Shops.Register(G);
        Live->Windbreaks.Register(G);
        Live->Onsong.Register(G);
        const TArray<TSharedPtr<FJsonValue>>* Anchor=nullptr;
        if (G->TryGetArrayField(TEXT("display"),Anchor) && Anchor && Anchor->Num()==5 &&
            G->GetStringField(TEXT("category"))==TEXT("prop") && G->GetStringField(TEXT("id")).StartsWith(TEXT("exhibits/")))
        {
            double P[5];
            int32 I=0;
            for (;I<5;++I)
            {
                const auto& Field=(*Anchor)[I];
                if (!Field.IsValid() || Field->Type!=EJson::Number || !Field->TryGetNumber(P[I])) break;
            }
            if (I==5 && KoopScenery::ValidDisplay(P))
            {
                const FIntPoint Key(static_cast<int32>(P[0]),static_cast<int32>(P[1]));
                auto& Set=Live->Displays.FindOrAdd(Key).AddDefaulted_GetRef();
                Set.Asset=G->GetStringField(TEXT("id"));
                // The main water ribbon extends under the banks. General
                // spans join at district range, handrails at street range.
                if (Set.Asset.StartsWith(TEXT("exhibits/han-")))
                {
                    if (Set.Asset.EndsWith(TEXT("/0"))) Set.VisibleFrom=KoopScenery::Vista;
                    else if (Set.Asset.EndsWith(TEXT("/1"))) Set.VisibleFrom=KoopScenery::District;
                }
                Set.Transforms.Emplace(FQuat::Identity,FVector(P[2],P[3],P[4]),FVector::OneVector);
                if (Set.Asset.StartsWith(TEXT("exhibits/hangang-pool-"))) Set.VisibleFrom=KoopScenery::District;
                if (Set.Asset.StartsWith(TEXT("exhibits/pond-")))
                {
                    Set.VisibleFrom=KoopScenery::District;
                    AddGardenTrees(G,Live->Displays.FindChecked(Key));
                }
            }
        }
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
    if (bCinematic && !Live->bBaseOnly)
    {
        Live->Clouds.Open(this,Sun.Get(),Realtime.IsValid());
        Live->Rainbow.Open(this,KoopSurfaces::RainbowName(),-10);
        Live->Lunar.Open(this,KoopSurfaces::MoonName(),-20);
        Live->Stars.Open(this,KoopSurfaces::StarsName(),-30);
    }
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
    CSV_SCOPED_TIMING_STAT(KOOP, LiveTick);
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
        L.FocusedAt = 0;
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
    KoopLayers::Frame Layers;
    const auto& Packet=Layers.Base;
    if (L.ReadFrame(Layers))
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
            L.bCycleCamera = false;
            L.FractionX = L.FractionY = 0;
        }
        if (F.Serial > L.Last && F.East > -1000 && F.East < 1000 && F.South > -1000 && F.South < 1000)
        {
            L.Seen = Now;
            L.Last = F.Serial;
            L.bCycleCamera = (Layers.Viewer & KoopLayers::CycleCamera) != 0;
            const FIntPoint Centre(F.East,F.South);
            if (L.Centre != Centre)
            {
                CSV_SCOPED_TIMING_STAT(KoopWorld,Rebase);
                L.StepRelief(Now,false,TEXT("move"));
                L.Centre = Centre;
                L.RoadOrigin(L.Materials.FindRef(int32(KoopLive::Surface::Road)).Get());
                L.LakeOrigin(L.Materials.FindRef(int32(KoopLive::Surface::Water)).Get());
                L.Outer.Rebase(Centre);
                L.SignAt = 0.;
                L.StreetAt = 0;
                L.PoseWindow.Clear();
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
                L.RebaseStaging();
            }
            L.LightFocus = LivePoint(F.Player);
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
                L.Skyline.Focus(V.VerticalFov,Height);
                L.Stars.Focus(Height);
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
            const float Dust=Air.Dust*Layers.Atmosphere.Yellow;
            L.Secondary.Submit(Layers.Labels.Items ? Layers.Labels : Layers.Secondary);
            const bool bTour=L.Tour(this,Layers.Tour,LivePoint(F.View.Eye));
            if (Layers.Match.Info.Kind==KoopMatch::Dome && !bTour)
            {
                L.Sports.Clear();
                L.Roster.Clear();
            }
            else
            {
                L.Sports.Submit(Layers.Match);
                L.Roster.Submit(Layers.Match,Layers.Roster,L.bCinematic ? Layers.FineRoster : KoopRoster::CloseView{});
            }
            L.Interior(this,Packet,Layers.Interior,Layers.Serving,bTour || Layers.Secondary.Enclosed(
                [&L](const KoopScene::Pose& Row){return L.Secondary.Visible(Row);}));
            L.bPassage=L.bCinematic && !L.bBaseOnly && !L.bInside && !L.bCutaway && Layers.HasPassage;
            L.bSheltered=L.bPassage && (Layers.Entry.Flags&KoopLayers::Passage::Interior)!=0;
            if (const auto Active=L.Entrance.Pin())
                Active->Draw(this,L.bPassage ? Layers.Entry : KoopLayers::Passage{});
            const bool bLightPitch=!L.bBaseOnly && PitchLights.GetValueOnGameThread()!=0;
            const bool bLightPaper=!L.bBaseOnly && LanternLights.GetValueOnGameThread()!=0;
            const FVector SeatEye=LivePoint(F.View.Eye);
            if (L.bCinematic && !L.bInside && !L.bCutaway) for (auto& Region:L.Loaded)
            {
                for (auto& Stand:Region.Value.Stands)
                {
                    Stand.Draw(SeatEye);
                    Stand.Fans.Draw(Layers.Match.Fans);
                    if (!Stand.Pitch.Banks.IsEmpty())
                        Stand.Pitch.Tick(this,Stand.Chairs.Get(),Stand.Site,SeatEye,L.SitePhase,L.Night,bLightPitch);
                }
                for (auto& Trim:Region.Value.Eaves) Trim.Draw(SeatEye);
                if (Region.Value.Canopy) Region.Value.Canopy->Tick(this,SeatEye,L.SitePhase,L.Night,bLightPaper);
            }
            if (L.bBaseOnly || L.bInside || !Layers.Activities.Count) L.Activities.Clear();
            else L.Activities.Submit(L.Folder,Layers.Activities,Centre);
            // Choose the current scene before touching the directional lights.
            FLinearColor Ray=FLinearColor::Black;
            if (L.bCutaway)
            {
                Sky->SetIntensity(Layers.Secondary.Ambient/PI);
                Sky->SetLightColor(FLinearColor(.94f,.96f,1.f));
                Sun->SetIntensity(Layers.Secondary.Key);
                Sun->SetLightColor(FLinearColor(1.f,.97f,.91f));
                if (L.Aim.Stage()) Sun->SetWorldRotation(FVector(-4.,3.,-8.).Rotation());
                Moon->SetIntensity(0);
            }
            else
            {
                const float SunPower=L.bInside ? .5f*Packet.Room.Ambient :
                    DirectLight(F.Altitude) * (1.f-.65f*Air.Cloud);
                const float MoonPower=L.bInside ? 0.f : .45f * F.MoonFraction * (1.f-Daylight) *
                    FMath::SmoothStep(0.f,12.f,F.MoonAltitude) * (1.f-.8f*Air.Cloud);
                const auto Turn=L.Aim.World(F.Altitude,F.Azimuth,SunPower>0,
                    F.MoonAltitude,F.MoonAzimuth,MoonPower>0);
                Ray=AimSun(FRotator(-L.Aim.Sun.Altitude,L.Aim.Sun.Azimuth+180.,0),SunPower,Turn.Solar);
                Sun->SetLightColor(FLinearColor::LerpUsingHSV(FLinearColor(1.f,.42f,.18f),
                    FLinearColor(1.f,.93f,.78f),FMath::SmoothStep(0.f,15.f,F.Altitude)));
                if (Turn.Lunar)
                    Moon->SetWorldRotation(FRotator(-L.Aim.Moon.Altitude,L.Aim.Moon.Azimuth+180.,0));
                Moon->SetIntensity(MoonPower);
                Sky->SetIntensity(L.bInside ? Packet.Room.Ambient : SkyLightLevel(Daylight,Air.Cloud)*(1.f+3.f*Air.Flash));
                    Sky->SetLightColor(FLinearColor(1.f,1.f-.11f*Dust,1.f-.29f*Dust));
            }
            L.Fixtures(this,L.bInside || L.bCutaway || L.bBaseOnly ? KoopStreet::Batch{} : Layers.Fixtures);
            const bool Outside=!L.bInside && !L.bCutaway;
            const float FallbackFog=Outside ? .014f+.028f*Air.Cloud+.025f*F.Wet+
                FMath::Max(.055f*Air.Dust,F.Weather==1 ? .055f : 0.f) : 0.f;
            L.Visibility.Update(*Haze.Get(),Layers.Horizon,F.View.Eye.Z,Daylight,
                Outside && L.bCinematic && !L.bBaseOnly && OriginalVisibility.GetValueOnGameThread()!=0,FallbackFog);
            L.Clouds.Apply(F,Now,Air.Cloud,Outside && VolumeClouds.GetValueOnGameThread()!=0);
            L.Rainbow.Apply(Layers.Rainbow,LivePoint(F.View.Eye),Outside && ShowRainbow.GetValueOnGameThread()!=0);
            L.Lunar.Apply(Moon.Get(),L.Folder,F,Layers.Moon,Outside && ShowMoon.GetValueOnGameThread()!=0,Now);
            L.Stars.Apply(L.Folder,F,Layers.Stars,Outside && ShowStars.GetValueOnGameThread()!=0,Now);
            L.SiteSeason.Apply(Outside && !L.bBaseOnly ? Layers.Sites : KoopSiteSeason::State{});
            if (L.Onsong.Apply(this,Outside && !L.bBaseOnly ? Layers.Onsong : KoopOnsong::Batch{},
                [&](const FJsonLink& Group){return LiveBatches(this,L,Group,FVector::ZeroVector);},
                [&](){return L.Surface(this,KoopLive::Surface::Model);})) L.StreetAt=0;
            L.Shops.Apply(Outside && !L.bBaseOnly ? Layers.Shops : KoopShops::Batch{},
                [&](const FJsonLink& Group){return LiveBatches(this,L,Group,FVector::ZeroVector);});
            L.Windbreaks.Apply(Outside && L.bCinematic && !L.bBaseOnly ? Layers.Windbreaks : KoopWindbreaks::Batch{},
                [&](const FJsonLink& Group){return LiveBatches(this,L,Group,FVector::ZeroVector);});
            const float CityGlow=Layers.NightSky.Stars ? Layers.NightSky.Sky.Glow : .55f;
            UpdateExterior(F.Altitude,Air.Cloud,Dust,Outside,F.MoonFraction,CityGlow);
            L.NightSky.Draw(this,Layers.NightSky,LivePoint(F.View.Eye),Air.Cloud,Air.Dust,Outside && !Layers.Stars.Revision && ShowStars.GetValueOnGameThread()!=0);
            L.Observer=LivePoint(F.Player);
            L.BeaconEye=LivePoint(F.View.Eye);
            L.BeaconMs=FMath::Fmod(double(F.Hour)+15.,24.)*3600000.;
            L.BeaconGlow=Outside && !L.bBaseOnly ? 1.f-Daylight : 0.f;
            L.BeaconMist=F.Weather==1 ? 1.f : F.Weather==2 || F.Weather==3 ? .7f : 0.f;
            L.WindState=Outside && !L.bBaseOnly ? Layers.Turbines : KoopWindFarms::Weather{};
            L.Windows(Layers,Outside ? Ray : FLinearColor::Black);
            L.Skyline.Update(Outside && !L.bBaseOnly ? Layers.Skyline : 0.f);
            L.Tower.Update(Outside && !L.bBaseOnly ? Layers.Tower : KoopTowerLight::Tint{});
            L.Pools.Apply(Outside && L.bCinematic && !L.bBaseOnly ? Layers.Pools : KoopLayers::PoolState{});
            L.Han.Conditions(Outside && Layers.HasRiver ? Layers.Han : KoopLayers::River{});
            L.SampledWind=KoopTreeWind::Pressure(F.Wind.X,F.Wind.Y);
            L.SeaAir.R=FMath::Clamp(F.Wind.X,-30.f,30.f);
            L.SeaAir.G=FMath::Clamp(F.Wind.Y,-30.f,30.f);
            L.Weather(1.f-Daylight,Outside ? Air.Wet : 0.f,Outside ? Air.Snow : 0.f,
                Outside && F.Weather==2 ? Layers.Atmosphere.Density : 0.f);
            L.Han.Display(L.SitePhase,L.Night,Outside);
            if (L.bCinematic && !L.bBaseOnly)
                L.Pavement.Apply(L.Materials.FindRef(int32(KoopLive::Surface::Road)).Get(),
                                  Outside && Layers.HasGround ? &Layers.Ground : nullptr);
            L.Shower.Set(Layers,Daylight);
            L.Yards.Update(Outside ? Layers.Yard : KoopYard::Sample{});
            L.MeadowInfo=Layers.Meadow;
            L.Animate(this,Layers);
        }
    }
    if (!L.Last) return;
    int32 ViewWidth=0,ViewHeight=0;
    GetViewportSize(ViewWidth,ViewHeight);
    if (Now-L.Seen>.5)
    {
        L.Activities.Clear();
        L.Pavement.Hide();
        if (const auto Active=L.Entrance.Pin()) Active->Clear();
        L.Yards.Update(KoopYard::Sample{});
    }
    L.PumpLayers(this);
    L.Shower.Draw(this,Now,!L.bBaseOnly && !L.bInside && !L.bCutaway && !L.bSheltered && Now-L.Seen<=.5,ViewHeight);
    UGameViewportClient* Client = GetWorld()->GetGameViewport();
    const bool bFocused = Client && Client->Viewport && Client->Viewport->HasFocus();
    // Only measure intervals bounded by two focused play ticks. F8 and
    // switching to another app should not register as long render stalls.
    CSV_CUSTOM_STAT(KOOP, PlayIntervalMs,
        float(bFocused && L.FocusedAt>0 ? (Now-L.FocusedAt)*1000. : 0.), ECsvCustomStatOp::Set);
    CSV_CUSTOM_STAT(KOOP, SourceAgeMs, float((Now-L.Seen)*1000.), ECsvCustomStatOp::Set);
    if (Realtime && PresentationFrames>=12)
    {
        int32 Percent;
        float GPU;
        const bool bFresh=bFocused && L.FocusedAt>0 && Now-L.Seen<=.5;
        if (TickRealtime(bFresh,Percent,GPU))
        {
            CSV_CUSTOM_STAT(KOOP, PrimaryPercent, Percent, ECsvCustomStatOp::Set);
            CSV_CUSTOM_STAT(KOOP, RenderGpuMs, GPU, ECsvCustomStatOp::Set);
        }
    }
    L.FocusedAt=bFocused ? Now : 0.;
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
    CSV_CUSTOM_STAT(KOOP, ResidentTiles, L.Loaded.Num(), ECsvCustomStatOp::Set);
    CSV_CUSTOM_STAT(KOOP, StreetHeads, L.StreetSlots.VisibleCount(), ECsvCustomStatOp::Set);
    CSV_CUSTOM_STAT(KOOP, StreetShadows, L.StreetSlots.ShadowCount(), ECsvCustomStatOp::Set);
    CSV_CUSTOM_STAT(KOOP, LitVehicles, L.CarSlots.VisibleCount(), ECsvCustomStatOp::Set);
    CSV_CUSTOM_STAT(KOOP, TrafficShadows, L.CarSlots.ShadowCount(), ECsvCustomStatOp::Set);
}
