#include "KoopGameMode.h"
#include "KoopFrame.h"
#include "KoopFrameReader.h"
#include "KoopActorUpdates.h"
#include "KoopScenery.h"
#include "KoopChannelTerrain.h"
#include "KoopEdges.h"
#include "KoopSurfaces.h"
#include "KoopLakePhase.h"
#include "KoopDress.h"
#include "KoopCrowdLayer.h"
#include "KoopWeatherLayer.h"
#include "KoopHaze.h"
#include "KoopSunAim.h"
#include "KoopCloudLayer.h"
#include "KoopRainbowLayer.h"
#include "KoopMoonLayer.h"
#include "KoopStarLayer.h"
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

#include "Async/Async.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/SpotLightComponent.h"
#include "Components/SkyLightComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/GameViewportClient.h"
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
#include "Misc/Paths.h"
#include "Misc/PackageName.h"
#include "ProceduralMeshComponent.h"
#include "ProfilingDebugging/CsvProfiler.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"
#include "UnrealClient.h"
#include "Widgets/SWindow.h"

// Join per-frame counters to UE's own game, render and optional GPU timings.
// No separate recorder, player identifiers, coordinates or gameplay data.
CSV_DEFINE_CATEGORY(KOOP, true);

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
static TAutoConsoleVariable<float> StreetDistance(
    TEXT("r.KOOP.StreetLightDistance"),120.f,
    TEXT("Street lighting radius in metres. 0 keeps the lenses only."));
static TAutoConsoleVariable<int32> StreetShadowLimit(
    TEXT("r.KOOP.StreetShadowLimit"),12,
    TEXT("Cinematic local street shadows (0-64). Does not limit visible lights."));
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
    bool bAlley;
    float Gain = 1.f;
    bool bShelter = false;
};
struct FPartMotion
{
    FVector Pivot = FVector::ZeroVector;
    bool bSpin = false;
    bool bSteer = false;
    bool bTail = false;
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
constexpr const TCHAR* TreeIDs[]={TEXT("models/tree-pine"),TEXT("models/tree-zelkova"),TEXT("models/tree-ginkgo")};
static_assert(UE_ARRAY_COUNT(TreeIDs)==KoopTrees::Groups::Kinds);
struct FSiteInstances
{
    FString Asset;
    KoopLandmark::Schedule Clock;
    KoopSkyline::FStrip Lamps;
    TSharedPtr<KoopHanShow::FPatch> River;
    TArray<FTransform> Transforms;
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
    FGround Ground;
    int32 Level = KoopScenery::Streets;
    FIntPoint Key;
    TArray<FTileData> Data;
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
FIncoming ReadRegion(const FString& Base, FIntPoint Key,int32 Layer=0)
{
    const double Started=FPlatformTime::Seconds();
    TArray<uint8> Data;
    KoopLive::Tile Record;
    if (!FFileHelper::LoadFileToArray(Data, *(Base + TEXT(".kwr"))) ||
        !Record.Open(Data.GetData(), Data.Num(), Key.X, Key.Y)) return {};
    FIncoming Result = MakeShared<FPendingRegion, ESPMode::ThreadSafe>();
    Result->Key = Key;
    const auto Layout=ReadLayout(Base + TEXT(".json"));
    if (Layout) ReadProps(*Result,Layout);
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
    Record.Each([&](KoopLive::Surface Type, const KoopGeometry::View& Mesh)
    {
        if (Layer && Result->Data.IsEmpty() && Type==KoopLive::Surface::Terrain)
        {
            auto Grid=MakeShared<KoopEdges::Grid,ESPMode::ThreadSafe>();
            if (Grid->Read(Mesh,Layer!=KoopScenery::Vista)) Result->Ground=Grid;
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
            if (Type==KoopLive::Surface::Road)
            {
                FProcMeshVertex& V=Section.ProcVertexBuffer[I];
                const KoopRoad::Survey Lane(Source);
                V.Color = FLinearColor(Lane.R,Lane.G,Lane.B,1.f).ToFColor(false);
                V.UV2 = FVector2D(Lane.LineX,Lane.LineY);
                V.UV3 = FVector2D(Lane.MarkX,Lane.MarkY);
            }
        }
        for (uint32 I = 0; I < Mesh.Indices; ++I) Section.ProcIndexBuffer[I] = Mesh.Index(I);
    });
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
                          const TMap<FIntPoint,int32>& Resident,const TArray<KoopChannelTerrain::FPlan>& Channels)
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
        auto Payload=ReadRegion(Path,Job.Key,Range.Horizon ? Job.Level : 0);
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
        for (const auto& Set : Payload->Props) Decoded+=Set.Transforms.GetAllocatedSize();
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

struct FLoadedRegion
{
    FGround Ground;
    bool bRefined=false;
    int32 Level = KoopScenery::Empty;
    TArray<FStreetHead> Streets;
    TArray<FSiteLight> SiteLights;
    TSharedPtr<FKoopCanopyLight> Canopy;
    TSharedPtr<FKoopPassageLayer> Passage;
    TArray<FYardPart> Outdoor;
    TArray<FKoopSeatLayer> Stands;
    TArray<FKoopEaveLayer> Eaves;
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> Props;
    void Move(const FVector& By)
    {
        if (Mesh.IsValid()) Mesh->SetWorldLocation(By);
        for (auto& Batch : Props) if (Batch.IsValid()) Batch->SetWorldLocation(By);
    }
    void Dispose()
    {
        for (auto& Stand:Stands) Stand.Pitch.Clear();
        if (Canopy) Canopy->Clear();
        Canopy.Reset();
        if (Passage) Passage->Clear();
        Passage.Reset();
        Stands.Reset();
        Eaves.Reset();
        SiteLights.Reset();
        Outdoor.Reset();
        if (Mesh.IsValid()) Mesh->DestroyComponent();
        for (auto& Batch : Props) if (Batch.IsValid()) Batch->DestroyComponent();
    }
};

struct FTileUpload
{
    FLoadedRegion Prepared;
    TSharedPtr<FStreamableHandle> Art;
    KoopScenery::UploadCursor Cursor;
    double Started=0., MaxSlice=0.;
    int32 Ticks=0, Rebases=0;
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
    FString Folder;
    FIntPoint Centre = FIntPoint::ZeroValue;
    TMap<FIntPoint,FLoadedRegion> Loaded;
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
    TArray<TWeakObjectPtr<UMaterialInstanceDynamic>> Lamps;
    uint32 SitePhase=3u;
    TArray<TWeakObjectPtr<UPointLightComponent>> Bulbs;
    TArray<TWeakObjectPtr<USpotLightComponent>> StreetPool;
    KoopLocalLights::Pool<KoopLocalLights::Anchor> StreetSlots;
    TArray<FStreetHead> VisibleHeads;
    FVector LightFocus = FVector::ZeroVector;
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
    bool bCinematic = false;
    KoopSunAim::Rig Aim;
    bool bInspect = false, bInside = false, bBaseOnly = false, bCutaway = false;
    TFuture<FSceneryBatch> Reading;
    FSceneryBatch BatchReady;
    int32 NextRegion = 0;
    KoopScenery::Range Range;
    TWeakObjectPtr<UProceduralMeshComponent> Staging;
    FIncoming Upload;
    FTileUpload TileUpload;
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
        const FString File=FPaths::Combine(Folder,TEXT("Latest.kwf"));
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

    void OfferExtensions(uint32 Features)
    {
        // Floor sections have no art dependency. Sports additionally
        // require the secondary scene and a working pose material.
        uint32 Capability=4u | 8192u; // Room visibility and independent table settings.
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

    void InviteLayers()
    {
        if (bBaseOnly) return;
        Crowd.Attach(Folder,Session);
        uint32 Features=KoopLayers::Supported(Crowd.Ready,Crowd.HasFaces,Crowd.Handsets.Ready(),
            Crowd.Flyers.Ready(),Crowd.Skewers.Ready(),Crowd.Umbrellas.Ready(),Crowd.Cups.Ready() && Crowd.Iced.Ready(),Crowd.HasBags());
        if (!bCinematic) Features&=~uint32(KoopLayers::PavementData|KoopLayers::SkylineData);
        else if (!FPackageName::DoesPackageExist(KoopSkyline::FView::Package()))
            Features&=~uint32(KoopLayers::SkylineData);
        if (bBaseOnly || !Shops.Ready()) Features&=~uint32(KoopLayers::ShopData);
        if (!bCinematic || bBaseOnly || !Windbreaks.Ready()) Features&=~uint32(KoopLayers::WindbreakData);
        if (!bCinematic || bBaseOnly || !Han.bReady) Features&=~uint32(KoopLayers::RiverData);
        if (!Secondary.Available()) Features&=~uint32(KoopLayers::SceneData);
        if (!bCinematic || !(Features&KoopLayers::SceneData) || !Catalog.Contains(FKoopHallLayer::Id()))
            Features&=~uint32(KoopLayers::HallData);
        if (!Catalog.Contains(TEXT("fixtures/bus-canopy")) || !Catalog.Contains(TEXT("fixtures/campus-led")))
            Features&=~uint32(KoopLayers::StreetData);
        OfferExtensions(Features);
        TArray<uint8> Ack;
        Ack.Append(reinterpret_cast<const uint8*>("KXA1"),4);
        Ack.Append(reinterpret_cast<const uint8*>(&Session),4);
        Ack.Append(reinterpret_cast<const uint8*>(&Features),4);
        const FString Out=FPaths::Combine(Folder,TEXT("Features.kxl"));
        const FString Temp=Out+TEXT(".partial");
        if (!FFileHelper::SaveArrayToFile(Ack,*Temp) || !IFileManager::Get().Move(*Out,*Temp,true))
            UE_LOG(LogTemp,Warning,TEXT("KOOP_LINK no layer acknowledgement, keeping base view"));
    }

    void PumpLayers(AKoopController* Owner)
    {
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
        if (Room.IsValid()) Room->DestroyComponent();
        Room.Reset();
        for (const auto& Bulb : Bulbs) if (Bulb.IsValid()) Bulb->DestroyComponent();
        Bulbs.Empty();
        Furniture = TFuture<FIncoming>();
        RoomSerial = 0;
        RoomLayout = {};
    }
    void Remove()
    {
        Outfit.Clear();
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
        ClearRoom();
        for (auto& Spot : StreetPool) if (Spot.IsValid()) Spot->DestroyComponent();
        StreetPool.Empty();
        StreetSlots = {};
        VisibleHeads.Reset();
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
        for (auto& Pair : Loaded) Pair.Value.Dispose();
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
        Lamps.Empty();
        SitePhase=3u;
        Reading = TFuture<FSceneryBatch>();
        CancelUpload();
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
    UMaterialInstanceDynamic* Surface(AKoopController* Owner, KoopLive::Surface Kind)
    {
        const int32 Id = int32(Kind);
        auto& Weak = Materials.FindOrAdd(Id);
        if (!Weak.IsValid())
        {
            const bool bFacade=Kind==KoopLive::Surface::Wall || Kind==KoopLive::Surface::Glass ||
                Kind==KoopLive::Surface::Shop;
            const FString Legacy=FString::Printf(TEXT("M_V4_%s_Front"),KoopSurfaces::Name(Kind));
            auto Load=[](const FString& Name)
            {
                const FString Path=TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name;
                return LoadObject<UMaterialInterface>(nullptr,*Path,nullptr,LOAD_NoWarn);
            };
            auto* Base=Kind==KoopLive::Surface::Water && bCinematic && !bBaseOnly ?
                Load(Legacy+KoopSurfaces::LakeKey()) : nullptr;
            if (!Base && Id<int32(UE_ARRAY_COUNT(KoopSurfaces::Styles)))
                Base=Load(Legacy+KoopSurfaces::Suffix());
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
        for (auto& Pair : Materials) if (Pair.Value.IsValid()) ApplyWeather(Pair.Value.Get());
        for (int32 I = Lamps.Num()-1; I >= 0; --I)
            if (!Lamps[I].IsValid()) Lamps.RemoveAtSwap(I);
            else if (bNightChanged) Lamps[I]->SetScalarParameterValue(TEXT("Night"),Night);
    }
    void Relief(FIntPoint Key)
    {
        auto* Tile=Loaded.Find(Key);
        if (!Tile || !Tile->Ground.IsValid() || Tile->Ground->Fine || !Tile->Mesh.IsValid()) return;
        KoopEdges::Around Ring{};
        bool bAdjacent=false;
        for (int32 J=-1;J<=1;++J) for (int32 I=-1;I<=1;++I)
        {
            const auto* Next=Loaded.Find(FIntPoint(Key.X+I,Key.Y+J));
            if (Next && Next->Ground.IsValid() && Next->Ground->Fine)
            {
                Ring[(J+1)*3+I+1]=Next->Ground.Get();
                bAdjacent=true;
            }
        }
        // Always start at the original elevations. Unloading the last
        // detailed neighbour must also undo the previous join, exactly.
        if (!bAdjacent && !Tile->bRefined) return;
        KoopEdges::Surface Rebuilt;
        if (!Rebuilt.Build(*Tile->Ground,Ring)) return;
        FProcMeshSection SectionData;
        SectionData.bEnableCollision=false;
        SectionData.bSectionVisible=true;
        SectionData.ProcVertexBuffer.SetNum(int32(Rebuilt.Points.size()));
        for (int32 I=0;I<SectionData.ProcVertexBuffer.Num();++I)
            BuildVertex(SectionData,I,Rebuilt.Points[I]);
        SectionData.ProcIndexBuffer.Append(Rebuilt.Indices.data(),int32(Rebuilt.Indices.size()));
        Tile->Mesh->SetProcMeshSection(0,SectionData);
        Tile->bRefined=bAdjacent;
    }
    void JoinNeighbours(FIntPoint Key)
    {
        if (!Range.Horizon) return;
        for (int32 J=-1;J<=1;++J) for (int32 I=-1;I<=1;++I)
            if (I || J) Relief(FIntPoint(Key.X+I,Key.Y+J));
    }
    void CancelUpload()
    {
        if (TileUpload.Art) TileUpload.Art->CancelHandle();
        TileUpload.Prepared.Dispose();
        TileUpload={};
        if (Staging.IsValid()) Staging->DestroyComponent();
        Staging.Reset();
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
            for (auto& Entry : Loaded)
            {
                if (Entry.Value.Mesh.IsValid()) Entry.Value.Mesh->SetVisibility(!bInside && !bCutaway);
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
        StreetAt = Now + .075;
        const double Reach = double(StreetDistance.GetValueOnGameThread()) * 100.;
        const APawn* Viewer = Owner->GetPawn();
        VisibleHeads.Reset();
        if (!bInside && !bCutaway && (Night>0.f || Onsong.Strength>0.f) && Reach > 0. && FMath::IsFinite(Reach) && Viewer)
        {
            const FVector Eye = Viewer->GetActorLocation();
            using KoopLocalLights::Fixture;
            auto Illuminate = [&](const FStreetHead& Head, const FVector& Shift, Fixture Kind)
            {
                // The original northern row already supplies its current fade.
                const float Gain=Head.Gain*(Kind==Fixture::Onsong ? 1.f : Night);
                if (Gain<=0.f) return;
                const FVector Point = Head.Centre + Shift;
                const double D2 = FVector::DistSquared(Point,Eye);
                if (D2 >= Reach*Reach) return;
                const float Fade = 1.f - FMath::SmoothStep(.72f,1.f,float(FMath::Sqrt(D2)/Reach));
                const int32 Index = VisibleHeads.Add(FStreetHead{Point,Head.bAlley,Gain*Fade,Head.bShelter});
                // Keep the original camera fade. Anchor the shadow budget at
                // the player so orbiting the camera can't churn nearby lights.
                StreetSlots.Add(KoopLocalLights::StreetKey(Point.X,Point.Y,Point.Z,Centre.X,Centre.Y,Kind),
                                FVector::DistSquared(Point,LightFocus), Index);
            };
            for (const auto& Head : DynamicHeads)
                Illuminate(Head,FVector::ZeroVector,Head.bShelter ? Fixture::Canopy : Fixture::Campus);
            if (Onsong.Strength>0.f) for (const auto& Bulb:Onsong.Heads)
                Illuminate(FStreetHead{Bulb,false,Onsong.Strength,false},FVector::ZeroVector,Fixture::Onsong);
            for (const auto& Region : Loaded)
            {
                const FVector Shift = FrameOffset(Region.Key,Centre);
                if (FMath::Abs(Shift.X-50000.-Eye.X)>50000.+Reach ||
                    FMath::Abs(Shift.Y+50000.-Eye.Y)>50000.+Reach) continue;
                for (const auto& Head : Region.Value.Streets)
                    Illuminate(Head,Shift,Head.bAlley ? Fixture::Alley : Fixture::Road);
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
                Spot->SetInnerConeAngle(28.f);
                Spot->SetOuterConeAngle(64.f);
                Spot->SetSourceRadius(12.f);
                Spot->SetWorldRotation(FRotator(-90,0,0));
                StreetPool[Row.Slot] = Spot;
            }
            Spot->SetCastShadows(Row.Shadow);
            if (Spot->GetComponentLocation() != Head.Centre) Spot->SetWorldLocation(Head.Centre);
            Spot->SetLightColor(Head.bShelter ? FLinearColor(1.f,.9f,.78f) :
                Head.bAlley ? FLinearColor(1.f,.62f,.31f) : FLinearColor(1.f,.78f,.5f));
            Spot->SetAttenuationRadius(Head.bShelter ? 620.f : Head.bAlley ? 1500.f : 2600.f);
            Spot->SetIntensity((Head.bAlley ? 120.f : 360.f)*Head.Gain);
            Spot->SetVisibility(true);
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
    void RequestBatch(double Now)
    {
        const bool bAhead=HasStaging();
        if (!Reads.CanRead(Now,Reading.IsValid(),bAhead,bCinematic && TileLookahead.GetValueOnGameThread()>0)) return;
        TMap<FIntPoint,int32> Resident;
        Resident.Reserve(Loaded.Num()+BatchReady.Num()+1);
        for (const auto& Pair : Loaded) Resident.Add(Pair.Key,Pair.Value.Level);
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
            [Root=Folder,Origin=Centre,Limits=Range,Current=MoveTemp(Resident),Cuts=Channels,bAhead]()
            {
                auto Batch=FindRegions(Root,Origin,Limits,Current,Cuts);
                for (auto& Item : Batch) Item->bPrefetched=bAhead;
                return Batch;
            });
    }
    void Stream(AKoopController* Owner, double Now)
    {
        CSV_SCOPED_TIMING_STAT(KOOP, StreamTiles);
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
        const double Until = FPlatformTime::Seconds() + .002;
        if (HasStaging()) RequestBatch(Now);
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
            // Unregistered terrain and hidden instance groups leave the old
            // tile visible during asynchronous loading, even on a room exit.
            const double TickStart=FPlatformTime::Seconds();
            if (!Staging.IsValid())
            {
                TileUpload.Started=TickStart;
                if (bCinematic) PrefetchProps();
                auto* Mesh=NewObject<UProceduralMeshComponent>(Owner);
                Owner->AddInstanceComponent(Mesh);
                Mesh->SetMobility(EComponentMobility::Movable);
                Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
                Mesh->SetCanEverAffectNavigation(false);
                if (Upload->Level==KoopScenery::Vista) Mesh->SetCastShadow(false);
                Staging=Mesh;
            }
            const FVector Offset=FrameOffset(Key,Centre);
            const bool bReady=!TileUpload.Art || TileUpload.Art->HasLoadCompleted();
            const bool bComplete=TileUpload.Cursor.Advance(Upload->Data.Num(),Upload->Props.Num(),bReady,
              [&](int32 Section)
              {
                auto& Pair=Upload->Data[Section];
                Staging->SetMaterial(Section,Surface(Owner,Pair.Key));
                Staging->SetProcMeshSection(Section,Pair.Value);
                if (!bBaseOnly && Pair.Key==KoopLive::Surface::Model) Districts.Track(Staging.Get(),Section,Pair.Value);
              },
              [&](int32 Index){ StageGroup(Owner,Upload->Props[Index],Offset); },
              [&](){ return FPlatformTime::Seconds()>=Until; });
            ++TileUpload.Ticks;
            if (!bComplete)
            {
                TileUpload.MaxSlice=FMath::Max(TileUpload.MaxSlice,FPlatformTime::Seconds()-TickStart);
                return;
            }
            // Apply exactly one patch per crossing to the still hidden
            // component. On any art failure restore the original triangles.
            int32 NextSection=Upload->Data.Num();
            for (const auto& Patch:Upload->Channels)
            {
                const auto& Ground=Patch.bShowChannel ? Patch.Open : Patch.Closed;
                if (Ground.ProcIndexBuffer.IsEmpty()) continue;
                Staging->SetMaterial(NextSection,Surface(Owner,KoopLive::Surface::Terrain));
                Staging->SetProcMeshSection(NextSection++,Ground);
            }
            bool bRemovedEdge=false;
            if (auto* PreviousEntry=Loaded.Find(Key))
            {
                bRemovedEdge=PreviousEntry->Ground.IsValid() && PreviousEntry->Ground->Fine;
                PreviousEntry->Dispose();
            }
            FLoadedRegion& Entry=Loaded.Add(Key,MoveTemp(TileUpload.Prepared));
            Entry.Level=Upload->Level;
            Entry.Mesh=Staging;
            Entry.Streets=MoveTemp(Upload->Streets);
            if (Entry.Level==KoopScenery::Streets || bRemovedEdge) StreetAt=0;
            Entry.Ground=Upload->Ground;
            if (Entry.Ground.IsValid() && !Entry.Ground->Fine) Relief(Key);
            Staging->SetWorldLocation(Offset);
            Staging->RegisterComponent();
            Staging.Reset();
            for (const auto& Light : Entry.SiteLights)
            {
                Light.Apply(SitePhase,Night);
                Light.SurfaceWeather(Wet,RainRate,Snow);
            }
            for (const auto& Part : Entry.Outdoor) Yards.Attach(Part);
            Entry.Outdoor.Reset();
            for (auto& Prop : Entry.Props) if (Prop.IsValid()) Prop->SetVisibility(true);
            if (Entry.Passage) Entrance=Entry.Passage;
            if (bRemovedEdge || (Entry.Ground.IsValid() && Entry.Ground->Fine)) JoinNeighbours(Key);
            if (bCinematic && Entry.Level==KoopScenery::Streets)
            {
                const double End=FPlatformTime::Seconds();
                UE_LOG(LogTemp,Display,TEXT("KOOP_TILE readMs=%.3f stageMs=%.3f peakMs=%.3f ticks=%d groups=%d prefetched=%d rebases=%d"),
                    Upload->ReadSeconds*1000.,(End-TileUpload.Started)*1000.,
                    FMath::Max(TileUpload.MaxSlice,End-TickStart)*1000.,TileUpload.Ticks,Upload->Props.Num(),
                    Upload->bPrefetched ? 1 : 0,TileUpload.Rebases);
            }
            TileUpload={};
            Upload.Reset();
            if (FPlatformTime::Seconds()>=Until) return;
        }
        BatchReady.Reset();
        NextRegion=0;
        RequestBatch(Now);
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
                          FJsonLink* Selected=nullptr,const KoopChannelTerrain::FPatch* Patch=nullptr)
{
    FInstanceList Result;
    if (!Group) return Result;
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
            auto* Batch = NewObject<UInstancedStaticMeshComponent>(Owner);
            Owner->AddInstanceComponent(Batch);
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
                auto* Mat = Span!=KoopSurfaces::EHan::None ?
                    View.Han.Bind(Span,Mesh->GetMaterial(0),Owner,View.bCinematic && !View.bBaseOnly,
                                  View.SitePhase,View.Night,View.Wet,View.Snow) :
                    UMaterialInstanceDynamic::Create(Tile ? Tile : Mesh->GetMaterial(0),Owner);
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
                    View.Lamps.Emplace(Mat);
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
                    else if (!bSelfLit) View.Lamps.Emplace(Mat);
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
            DynamicHeads.Add(FStreetHead{FVector(Head.North,Head.East,Head.Up),false,Head.Strength,Canopy});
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
    // Request only the preferred tier of each visible asset. The normal
    // reader below still validates the whole tier and can fall back to base.
    TSet<FSoftObjectPath> Paths;
    auto Include=[&](const FString& Package)
    {
        if (Package.IsEmpty()) return;
        FSoftObjectPath Path(Package+TEXT(".")+FPaths::GetCleanFilename(Package));
        if (!Path.ResolveObject()) Paths.Add(MoveTemp(Path));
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
    for (const auto& Set : Upload->Props)
    {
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
        if (!Set.bTree && Set.Transforms.Num()==1)
            VisitPalaceTrees(Candidate,[&](int32 Kind,const FTreeRows& Rows)
            {
                IncludeGroup(Catalog.FindRef(TreeIDs[Kind]),Rows.Num(),nullptr);
            });
    }
    if (!Paths.IsEmpty())
        TileUpload.Art=UAssetManager::GetStreamableManager().RequestAsyncLoad(Paths.Array());
}

void FKoopLiveView::StageGroup(AKoopController* Owner,const FSiteInstances& Set,FVector Offset)
{
    if (Set.River)
    {
        if (bCinematic && !bBaseOnly && Staging.IsValid())
            Han.Shows.Stage(Owner,*Staging.Get(),*Set.River);
        return;
    }
    auto& Prepared=TileUpload.Prepared;
    FKoopSeatLayer Stand;
    FKoopEaveLayer Trim;
    const bool bSingle=Set.Transforms.Num()==1;
    FJsonLink Selected;
    auto* Patch=bSingle && !Set.bTree ? Upload->PatchFor(Set.Asset) : nullptr;
    auto Batches=LiveBatches(Owner,*this,Catalog.FindRef(Set.Asset),Offset,nullptr,false,
                             &Set.Clock,&Prepared.SiteLights,true,bSingle ? &Stand : nullptr,bSingle ? &Trim : nullptr,
                             bSingle ? &Prepared.Outdoor : nullptr,Upload->Level,
                             bSingle && !Set.bTree ? &Selected : nullptr,Patch);
    if (Patch && Selected)
    {
        const auto* Area=KoopChannelTerrain::Grounds(*Selected);
        Patch->bShowChannel=Area && Area->HasField(TEXT("cut"));
    }
    if (Set.bTree && Set.Asset!=TreeIDs[0] && Batches.IsEmpty())
        Batches=LiveBatches(Owner,*this,Catalog.FindRef(TreeIDs[0]),Offset,nullptr,false,
                            nullptr,nullptr,true);
    if (bSingle && bCinematic && !bBaseOnly && Set.Lamps && !Batches.IsEmpty() && Staging.IsValid())
        Skyline.Stage(Owner,*Staging.Get(),*Set.Lamps);
    for (auto& B : Batches) if (B.IsValid())
    {
        if (B==Stand.Chairs || B->ComponentHasTag(TEXT("StadiumFans")) || B->ComponentHasTag(TEXT("YardMotion"))) continue;
        if (Set.bTree) B->SetCastShadow(false);
        B->AddInstances(Set.Transforms,false,false,false);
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
                Destination.Streets.Add(FStreetHead{FVector(V[0],V[1],V[2]),V[3] == 1.});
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
            Set=&Sets.Emplace_GetRef(Index);
        }
        Destination.Props[*Set].Transforms.Emplace(FRotator(0,Angle,0),Location,Scale);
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
            const FVector Aim = bHead ? FVector(-1.,Side*.045,-.105) : FVector(1.,Side*.24,-.26);
            const FVector Direction = Car.Pose.TransformVectorNoScale(Aim).GetSafeNormal();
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
    const auto& Packet=Layers.Base;
    // Local copy only. Never move the packet, the camera or the
    // network actor onto the individual stones of a visual tier.
    auto F = Packet.State;
    TArray<FVehicleLights,TInlineAllocator<24>> Cars;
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
    const bool bHidden=(PlayerFlags&KoopScene::Hidden)!=0 ||
        (Layers.Entry.Flags&KoopLayers::Passage::Eye)!=0;
    const bool bSeated=(PlayerFlags&KoopScene::Seated)!=0;
    if (bPassage && F.Mode==1 && !bHidden && !bSeated && (Layers.Entry.Flags&KoopLayers::Passage::Prompt))
    {
        if (const auto Active=Entrance.Pin())
            F.Player.Z+=float(Active->Lift(LivePoint(F.Player)));
    }
    if (bHidden || bSeated) Outfit.Visible(false);
    const bool bFitted=!bHidden && !bSeated && Outfit.Apply(Owner,Folder,F);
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
    });
    for (uint32 I = 0; I < F.Count; ++I)
    {
        if (Crowd.Shown.Contains(I)) continue;
        const auto A = Packet.At(I);
        const FString Key = FString(A.Type == 1 ? TEXT("crowd/") : TEXT("traffic/")) + UTF8_TO_TCHAR(A.Model);
        Add(Key,A.At,A.Yaw,A.Scale,A.Pitch,A.Roll,A.Type == 2 ? &A : nullptr);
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
            if (bSameCount && !Changed.Upload(bFlightPart,M.bSteer,M.bSpin))
            {
                ++Reused;
                continue;
            }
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
        Model.Commit(bReady);
    }
    CSV_CUSTOM_STAT(KOOP, ActorBatchWrites, Submitted, ECsvCustomStatOp::Set);
    CSV_CUSTOM_STAT(KOOP, ActorBatchReuses, Reused, ECsvCustomStatOp::Set);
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
    Live->bCinematic = bCinematic;
    Live->bInspect = FParse::Param(FCommandLine::Get(),TEXT("KoopInspect"));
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
    if (!Live->bInspect)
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
    if (!GetPawn())
    {
        L.FocusedAt = 0;
        L.Controls(this,Now,true);
        return;
    }
    if (L.bInspect && L.Last)
    {
        L.Stream(this,Now);
        L.PumpLayers(this);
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
                L.Centre = Centre;
                L.RoadOrigin(L.Materials.FindRef(int32(KoopLive::Surface::Road)).Get());
                L.LakeOrigin(L.Materials.FindRef(int32(KoopLive::Surface::Water)).Get());
                L.StreetAt = 0;
                TArray<FIntPoint> Removed;
                for (auto It=L.Loaded.CreateIterator(); It; ++It)
                    if (L.Range.Wants(Centre.X,Centre.Y,It.Key().X,It.Key().Y,It.Value().Level,
                                      L.Range.Horizon>0 ? 1 : 0))
                        It.Value().Move(FrameOffset(It.Key(),Centre));
                    else
                    {
                        if (It.Value().Ground.IsValid() && It.Value().Ground->Fine) Removed.Add(It.Key());
                        It.Value().Dispose();
                        It.RemoveCurrent();
                    }
                for (const auto& Cell : Removed) L.JoinNeighbours(Cell);
                L.RebaseStaging();
            }
            L.LightFocus = LivePoint(F.Player);
            APawn* Pawn = GetPawn();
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
                FOV(FMath::RadiansToDegrees(2.f*FMath::Atan(Aspect*FMath::Tan(FMath::DegreesToRadians(.5f*V.VerticalFov)))));
            }
            const float Daylight = FMath::SmoothStep(-6.f,7.f,F.Altitude);
            const auto Air=KoopWeather::World(Layers);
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
                    8.f * FMath::SmoothStep(-2.f,12.f,F.Altitude) * (1.f-.65f*Air.Cloud);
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
                Sky->SetIntensity(L.bInside ? Packet.Room.Ambient : FMath::Lerp(.14f,.95f,Daylight)*(1.f+3.f*Air.Flash));
                const float Dust=Air.Dust*Layers.Atmosphere.Yellow;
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
            L.Windows(Layers,Outside ? Ray : FLinearColor::Black);
            L.Skyline.Update(Outside && !L.bBaseOnly ? Layers.Skyline : 0.f);
            L.Tower.Update(Outside && !L.bBaseOnly ? Layers.Tower : KoopTowerLight::Tint{});
            L.Pools.Apply(Outside && L.bCinematic && !L.bBaseOnly ? Layers.Pools : KoopLayers::PoolState{});
            L.Han.Conditions(Outside && Layers.HasRiver ? Layers.Han : KoopLayers::River{});
            L.Weather(1.f-Daylight,Outside ? Air.Wet : 0.f,Outside ? Air.Snow : 0.f,
                Outside && F.Weather==2 ? Layers.Atmosphere.Density : 0.f);
            L.Han.Display(L.SitePhase,L.Night,Outside);
            if (L.bCinematic && !L.bBaseOnly)
                L.Pavement.Apply(L.Materials.FindRef(int32(KoopLive::Surface::Road)).Get(),
                                  Outside && Layers.HasGround ? &Layers.Ground : nullptr);
            L.Shower.Set(Layers,Daylight);
            L.Yards.Update(Outside ? Layers.Yard : KoopYard::Sample{});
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
    L.Streets(this,Now);
    CSV_CUSTOM_STAT(KOOP, ResidentTiles, L.Loaded.Num(), ECsvCustomStatOp::Set);
    CSV_CUSTOM_STAT(KOOP, StreetHeads, L.StreetSlots.VisibleCount(), ECsvCustomStatOp::Set);
    CSV_CUSTOM_STAT(KOOP, StreetShadows, L.StreetSlots.ShadowCount(), ECsvCustomStatOp::Set);
    CSV_CUSTOM_STAT(KOOP, LitVehicles, L.CarSlots.VisibleCount(), ECsvCustomStatOp::Set);
    CSV_CUSTOM_STAT(KOOP, TrafficShadows, L.CarSlots.ShadowCount(), ECsvCustomStatOp::Set);
}
