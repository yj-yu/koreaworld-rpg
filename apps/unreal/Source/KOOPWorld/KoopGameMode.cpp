#include "KoopGameMode.h"
#include "KoopDetail.h"
#include "KoopSurfaces.h"
#include "KoopLakePhase.h"
#include "RenderUtils.h"
#include "RHI.h"
#include "DynamicRHI.h"
#include "KoopRealtime.h"
#include "KoopGiwa.h"
#include "KoopEaveLayer.h"
#include "KoopLanternLayer.h"
#include "KoopPace.h"

#include "Async/Async.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "UnrealClient.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "GameFramework/DefaultPawn.h"
#include "GameFramework/FloatingPawnMovement.h"
#include "HAL/FileManager.h"
#include "HAL/IConsoleManager.h"
#include "HAL/PlatformApplicationMisc.h"
#include "HAL/PlatformProcess.h"
#include "HAL/PlatformTime.h"
#include "InputCoreTypes.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/CommandLine.h"
#include "Misc/FileHelper.h"
#include "Misc/PackageName.h"
#include "Misc/Paths.h"
#include "Serialization/JsonSerializer.h"
#include "KoopOverlay.h"
#include "HAL/PlatformMisc.h"

// This process runs -game or a packaged client. Leave the desktop
// dynamic-resolution allowlist alone and adjust only primary TSR input.
// Stop writing immediately if the user changes the CVar in the console.
struct FKoopRealtimeView
{
    KoopRealtime::Scale Scale;
    IConsoleVariable* Size=nullptr;
    IConsoleVariable* DynamicMode=nullptr;
    EConsoleVariableFlags Source=ECVF_SetByConstructor;
    float Original=0.f,Last=0.f;
    double Previous=0.;
    bool Started=false;

    EConsoleVariableFlags Priority() const
    {
        return EConsoleVariableFlags(uint32(Size->GetFlags()) & uint32(ECVF_SetByMask));
    }
    bool Owns() const {return Size && Priority()==Source && Size->GetFloat()==Last;}

    ~FKoopRealtimeView()
    {
        if (Owns()) Size->Set(Original,Source);
    }

    void Apply(double GPU)
    {
        Last=float(Scale.Percent());
        Size->Set(Last,Source);
        if (!Owns()) {Size=nullptr;return;}
        UE_LOG(LogTemp,Display,TEXT("KOOP_REALTIME primary=%.0f gpu_ms=%.2f"),Last,GPU);
    }

    void Tick(bool bFresh,int32& Primary,float& GpuMs)
    {
        Primary=0;
        GpuMs=0.f;
        if (!Started)
        {
            Started=true;
            auto& Manager=IConsoleManager::Get();
            DynamicMode=Manager.FindConsoleVariable(TEXT("r.DynamicRes.OperationMode"));
            Size=Manager.FindConsoleVariable(TEXT("r.ScreenPercentage"));
            if (!Size || uint32(Priority())>uint32(ECVF_SetByGameSetting) ||
                (DynamicMode && DynamicMode->GetInt()!=0))
            {
                Size=nullptr;
                UE_LOG(LogTemp,Display,TEXT("KOOP_REALTIME preserving resolution override"));
                return;
            }
            Source=Priority();
            Original=Size->GetFloat();
            Apply(0.);
            return;
        }
        if (!Size) return;
        if (!Owns()) {Size=nullptr;return;}
        if (DynamicMode && DynamicMode->GetInt()!=0)
        {
            Size->Set(Original,Source);
            Size=nullptr;
            return;
        }
        if (!bFresh)
        {
            Scale.Pause();
            Previous=0.;
            return;
        }
        const double Now=FPlatformTime::Seconds();
        const double GPU=FPlatformTime::ToMilliseconds(RHIGetGPUFrameCycles());
        // The GPU query is from an earlier frame. Report the requested
        // ratio before any change, with zero for a missing timer.
        if (Previous>0.)
        {
            Primary=Scale.Percent();
            if (KoopRealtime::Scale::Measured(GPU)) GpuMs=float(GPU);
            if (Scale.Sample(GPU,(Now-Previous)*1000.)) Apply(GPU);
        }
        Previous=Now;
    }
};

namespace
{
using FKoopJson = TSharedPtr<FJsonObject>;
const FVector LampOrigin(-50000, 36000, 220000);
const FString AssetRoot(TEXT("/Game/KOOP/Generated/V4/"));

FVector VectorField(const FKoopJson& Obj, const TCHAR* Key)
{
    const auto& V = Obj->GetArrayField(Key);
    return FVector(V[0]->AsNumber(), V[1]->AsNumber(), V[2]->AsNumber());
}

bool ReadJson(const FString& Text, FKoopJson& Result)
{
    return FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Result) && Result.IsValid();
}

bool ValidDay(const FKoopJson& Entry)
{
    if (!Entry.IsValid() || !Entry->HasTypedField<EJson::Array>(TEXT("samples")) ||
        !Entry->HasTypedField<EJson::Array>(TEXT("residents")) ||
        Entry->GetArrayField(TEXT("samples")).Num() != 48 ||
        !Entry->GetArrayField(TEXT("residents")).Num()) return false;
    if (!Entry->HasTypedField<EJson::Object>(TEXT("sun"))) return false;
    const auto SunData = Entry->GetObjectField(TEXT("sun"));
    if (!SunData->HasTypedField<EJson::Array>(TEXT("track")) || SunData->GetArrayField(TEXT("track")).Num() != 48) return false;
    for (const auto& Row : SunData->GetArrayField(TEXT("track")))
    {
        const auto Info = Row->AsObject();
        if (!Info || !Info->HasTypedField<EJson::Number>(TEXT("phase")) ||
            !Info->HasTypedField<EJson::Object>(TEXT("sun")) || !Info->HasTypedField<EJson::Object>(TEXT("moon"))) return false;
    }
    for (const auto& Frame : Entry->GetArrayField(TEXT("samples")))
    {
        const auto S = Frame->AsObject();
        if (!S || S->GetIntegerField(TEXT("schema")) != 1 ||
            S->GetStringField(TEXT("world")) != TEXT("seoulworld-rpg")) return false;
    }
    for (const auto& Person : Entry->GetArrayField(TEXT("residents")))
        if (Person->AsObject()->GetArrayField(TEXT("activity")).Num() != 48) return false;
    return true;
}

UStaticMesh* ReadMesh(const FString& Package)
{
    const FString Object = Package + TEXT(".") + FPackageName::GetShortName(Package);
    if (auto* Ready = FindObject<UStaticMesh>(nullptr,*Object))
        if (!Ready->HasAnyFlags(RF_NeedLoad | RF_NeedPostLoad | RF_NeedPostLoadSubobjects)) return Ready;
    if (!FPackageName::DoesPackageExist(Package)) return nullptr;
    return LoadObject<UStaticMesh>(nullptr, *Object);
}
}

bool KoopSurfaces::AllowNaniteDetail(bool bCinematic)
{
    // Millions of small exposed faces depend on Nanite's cluster culling.
    // On an unsupported RHI avoid even queuing their fallback meshes.
    return bCinematic && UseNanite(GMaxRHIShaderPlatform,true,true);
}

FString KoopSurfaces::PartPackage(const FJsonObject& Part,EFinish Finish)
{
    FString Seats;
    if (Part.TryGetStringField(TEXT("seatPlan"),Seats))
    {
        if (Seats.Len()!=64) return FString();
        for (const TCHAR C:Seats) if (!FChar::IsHexDigit(C)) return FString();
    }
    const FString Original=AssetRoot+Part.GetStringField(TEXT("name"))+MeshRevision(Part,Seats);
    const FString Skin=ReliefSuffix(Finish,Part);
    if (!Skin.IsEmpty())
    {
        const FString Folded=Original+Skin;
        if (FPackageName::DoesPackageExist(Folded)) return Folded;
    }
    if (Finish==EFinish::Yard && (TurningKind(Part) || PaperKind(Part)))
    {
        const FString Fitted=Original+(TurningKind(Part) ? TurningSuffix() : PaperSuffix());
        if (FPackageName::DoesPackageExist(Fitted)) return Fitted;
    }
    return Original;
}

bool KoopSurfaces::BindPanes(UMaterialInstanceDynamic* Mat, const FJsonObject& Part)
{
    if (Lobby(Part))
    {
        Mat->SetScalarParameterValue(TEXT("LobbyDepth"),1.f);
        return false;
    }
    if (Part.HasField(TEXT("officeBands")))
    {
        // The room sits behind the real glass. Never send rain to it.
        Mat->SetScalarParameterValue(TEXT("OfficeDepth"),1.f);
        return false;
    }
    const TArray<TSharedPtr<FJsonValue>>* Values=nullptr;
    if (!Part.TryGetArrayField(TEXT("paneGrid"),Values) || !Values || Values->Num()!=4) return false;
    double Grid[4];
    for (int32 I=0;I<4;++I)
        if (!(*Values)[I]->TryGetNumber(Grid[I]) || !(Grid[I]>0. && Grid[I]<=.5)) return false;
    if (Part.HasField(TEXT("paneRail")))
    {
        double Split=0.;
        if (!Part.TryGetNumberField(TEXT("paneRail"),Split) ||
            !(Split>2.*Grid[3] && Split<1.-2.*Grid[3])) return false;
        Mat->SetScalarParameterValue(TEXT("PaneRail"),float(Split));
    }
    Mat->SetVectorParameterValue(TEXT("PaneGrid"),FLinearColor(Grid[0],Grid[1],Grid[2],Grid[3]));
    return true;
}

UStaticMesh* KoopSurfaces::LoadPart(const FJsonObject& Part,EFinish Finish)
{
    const FString Package = PartPackage(Part,Finish);
    if (Package.IsEmpty()) return nullptr;
    UStaticMesh* Mesh = ReadMesh(Package);
    const FString Skin=ReliefSuffix(Finish,Part);
    if (!Skin.IsEmpty() && Package.EndsWith(Skin) && (!Mesh || !Mesh->GetMaterial(0))) return LoadPart(Part);
    if (Finish==EFinish::Yard && TurningKind(Part) && !Mesh && Package.EndsWith(TurningSuffix())) return LoadPart(Part);
    if (Finish==EFinish::Yard && PaperKind(Part) && Package.EndsWith(PaperSuffix()) &&
        (!Mesh || (PaperKind(Part)==1 && !KoopLanterns::Ready(Mesh)))) return LoadPart(Part);
    // Retain the same fallback for older local inspection bakes in both modes.
    if (!Mesh && !Part.HasField(TEXT("seatPlan")) && !YardProfile(Part) && !YardSlot(Part))
    {
        const FString Legacy = AssetRoot + Part.GetStringField(TEXT("name"));
        if (Legacy != Package) Mesh = ReadMesh(Legacy);
    }
    return Mesh;
}

UMaterialInterface* FKoopGiwa::Resolve(const FJsonObject& Variant,const FJsonObject& Part) const
{
    const FString Path=Package(Variant,Part);
    if (Path.IsEmpty()) return nullptr;
    return LoadObject<UMaterialInterface>(nullptr,*(Path+TEXT(".")+FPaths::GetCleanFilename(Path)),nullptr,LOAD_NoWarn);
}

AKoopGameMode::AKoopGameMode()
{
    DefaultPawnClass = ADefaultPawn::StaticClass();
    PlayerControllerClass = AKoopController::StaticClass();
}

void AKoopController::BeginPlay()
{
    Super::BeginPlay();
    if (!IsLocalController()) return;
    SetActorHiddenInGame(false);
    const bool bRealtime=FParse::Param(FCommandLine::Get(),TEXT("KoopRealtime"));
    bCinematic = bRealtime || FParse::Param(FCommandLine::Get(), TEXT("KoopCinematic"));
    if (bRealtime) Realtime=MakeShared<FKoopRealtimeView>();
    if (LinkLocalGame()) return;
    bContext = !FParse::Param(FCommandLine::Get(), TEXT("KoopCentre"));
    bVerify = FParse::Param(FCommandLine::Get(), TEXT("KoopVerify"));
    bMeasure = FParse::Param(FCommandLine::Get(), TEXT("KoopBenchmark"));
    bBase = FParse::Param(FCommandLine::Get(), TEXT("KoopBase"));
    bEnglish = FParse::Param(FCommandLine::Get(), TEXT("KoopEnglish"));
    FString Review;
    if (FParse::Value(FCommandLine::Get(), TEXT("KoopCapture="), Review))
    {
        FGuid Run;
        if (!FGuid::ParseExact(Review, EGuidFormats::Digits, Run))
        {
            FPlatformMisc::RequestExitWithStatus(false, 2);
            return;
        }
        ReviewDirectory = FPaths::ConvertRelativePathToFull(
            FPaths::Combine(FPaths::ProjectSavedDir(), TEXT("KOOP-Review"), Review));
        if (!IFileManager::Get().MakeDirectory(*ReviewDirectory, true))
        { Fail(TEXT("Cannot create review directory")); return; }
    }
    CreatePanel();
    if (!LoadWorld())
    {
        Fail(TEXT("Run the KO-OP editor bake and check the pack."));
        return;
    }
    SetupLighting();
    bLoaded = true;
    SetIgnoreLookInput(true);
    SetInputMode(FInputModeGameAndUI().SetHideCursorDuringCapture(false).SetLockMouseToViewportBehavior(EMouseLockMode::DoNotLock));
    bShowMouseCursor = !bVerify && !bMeasure && ReviewDirectory.IsEmpty();
    ResetView();
    UpdateView();
}

bool AKoopController::LoadWorld()
{
    FString Text;
    const FString Filename = FPaths::Combine(FPaths::ProjectContentDir(), TEXT("KOOP/Runtime/World.json"));
    if (!FFileHelper::LoadFileToString(Text, *Filename) || !ReadJson(Text, Document) ||
        Document->GetIntegerField(TEXT("schema")) != 1 ||
        Document->GetStringField(TEXT("world")) != TEXT("seoulworld-rpg") ||
        Document->GetStringField(TEXT("unit")) != TEXT("cm") ||
        Document->GetArrayField(TEXT("days")).Num() != 2) return false;
    for (const auto& V : Document->GetArrayField(TEXT("days")))
        if (!ValidDay(V->AsObject())) return false;
    const auto Layout = Document->GetObjectField(TEXT("layout"));
    for (const auto* Field : { TEXT("instances"), TEXT("trees") })
        for (const auto& Value : Layout->GetArrayField(Field))
        {
            const auto Row = Value->AsObject();
            Placements.FindOrAdd(Row->GetStringField(TEXT("asset"))).Emplace(
                FRotator(0, Row->GetNumberField(TEXT("yaw")), 0),
                VectorField(Row, TEXT("location")), VectorField(Row, TEXT("scale")));
            ++PlacedCount;
        }
#if !UE_BUILD_SHIPPING
    // Set by the local launcher, never by downloaded assets, URLs or save data.
    LocalRuntime = FPlatformMisc::GetEnvironmentVariable(TEXT("KOOP_NODE"));
    LocalEntry = FPlatformMisc::GetEnvironmentVariable(TEXT("KOOP_DAY_SCRIPT"));
    if (FPaths::IsRelative(LocalEntry) || FPaths::IsRelative(LocalRuntime) ||
        !FPaths::FileExists(LocalEntry) || !FPaths::FileExists(LocalRuntime)) LocalRuntime.Empty();
#endif
    if (bCinematic) Giwa=MakeShared<FKoopGiwa>(FKoopGiwa::Find(*Document));
    return DrawGroups(false);
}

bool AKoopController::DrawGroups(bool bModelsOnly)
{
    for (const auto& Value : Document->GetArrayField(TEXT("groups")))
    {
        const auto Group = Value->AsObject();
        if (Group->GetStringField(TEXT("id")) == TEXT("context") && !bContext) continue;
        if (bModelsOnly && Group->GetStringField(TEXT("category")) == TEXT("map")) continue;
        const FString ID = Group->GetStringField(TEXT("id"));
        if ((Placements.Contains(ID) || Group->GetStringField(TEXT("category")) == TEXT("map")) &&
            !DrawGroup(Group)) return false;
        if ((ID == Document->GetStringField(TEXT("light")) || ID == Document->GetStringField(TEXT("entrance"))) &&
            !DrawGroup(Group, true)) return false;
    }
    return true;
}

bool AKoopController::DrawGroup(const FKoopJson& Group, bool bShowcase)
{
    const FString ID = Group->GetStringField(TEXT("id"));
    const FString Category = Group->GetStringField(TEXT("category"));
    const bool bEntry = ID == Document->GetStringField(TEXT("entrance"));
    const bool bMap = Category == TEXT("map");
    auto& Destination = bShowcase ? Studio : City;
    TArray<FTransform> Single;
    Single.Emplace(bShowcase ? LampOrigin : FVector::ZeroVector);
    const auto* Poses = bShowcase || bMap ? &Single : Placements.Find(ID);
    if (!Poses) return false;

    const bool bLayered = !bBase && !bShowcase && !bMap && Group->GetArrayField(TEXT("variants")).Num() > 1;
    FKoopModelLevels* Model = bLayered ? &Levels.FindOrAdd(ID) : nullptr;
    // Select a complete model, never a mixture of pieces from different tiers.
    for (const auto& Value : Group->GetArrayField(TEXT("variants")))
    {
        const auto Variant = Value->AsObject();
        const FString Tier = Variant->GetStringField(TEXT("tier"));
        if (bBase && Tier != TEXT("base")) continue;
        if (!KoopSurfaces::AllowVariant(*Variant,bCinematic)) continue;
        const int32 Level = Tier == TEXT("ultra") ? 2 : Tier == TEXT("detail") ? 1 : 0;
        if (Model && !Model->Batches[Level].IsEmpty()) continue;
        const auto& Parts = Variant->GetArrayField(TEXT("parts"));
        // This inspection scene has no live camera window for seating.
        if (!Parts.IsEmpty() && Parts.Last()->AsObject()->HasField(TEXT("seatPlan"))) continue;
        TArray<UStaticMesh*> Meshes;
        const bool bAuthored = Variant->HasField(TEXT("package"));
        if (bAuthored)
        {
            const FString Path = Variant->GetStringField(TEXT("package"));
            if (!Path.StartsWith(TEXT("/Game/KOOP/Art/"))) continue;
            UStaticMesh* Art = ReadMesh(Path);
            if (!Art) continue;
            const auto Bounds = Art->GetBoundingBox();
            if (!Bounds.Min.Equals(VectorField(Variant, TEXT("min")), .2) ||
                !Bounds.Max.Equals(VectorField(Variant, TEXT("max")), .2)) continue;
            Meshes.Add(Art);
        }
        else
        {
            for (const auto& Part : Parts)
            {
                UStaticMesh* Mesh = KoopSurfaces::LoadPart(*Part->AsObject(),
                    KoopSurfaces::SelectFinish(Poses->Num()==1 && Variant->HasField(TEXT("yardFinish")),
                        bCinematic && !bBase,*Group,*Variant,*Part->AsObject()));
                if (!Mesh) break;
                Meshes.Add(Mesh);
            }
            if (Meshes.Num() != Parts.Num() || !Meshes.Num()) continue;
        }
        if (bShowcase)
        {
            if (bEntry) EntranceTier = Tier;
            else LampTier = Tier;
        }
        for (int32 I = 0; I < Meshes.Num(); ++I)
        {
            // These shapes have no static world transform. The live
            // viewer supplies one when the browser shows the object.
            const int32 Slot=bAuthored ? 0 : KoopSurfaces::YardSlot(*Parts[I]->AsObject());
            if (Slot>0 && Slot<=4) continue;
            auto* Batch = NewObject<UInstancedStaticMeshComponent>(this);
            Batch->SetMobility(EComponentMobility::Movable);
            Batch->SetStaticMesh(Meshes[I]);
            Batch->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Batch->SetCanEverAffectNavigation(false);
            if (ID == TEXT("context")) Batch->ComponentTags.Add(TEXT("Context"));
            if (ID == TEXT("banks"))
            {
                Batch->ComponentTags.Add(TEXT("Banks"));
                Batch->SetCullDistance(bCinematic ? 0.f : 30000.f);
            }
            if (!bMap) Batch->ComponentTags.Add(TEXT("Variant"));
            if (bEntry && bShowcase) Batch->ComponentTags.Add(TEXT("Entrance"));
            if (!bAuthored)
            {
                const auto Part = Parts[I]->AsObject();
                const FString Surface = Part->GetStringField(TEXT("material"));
                auto* Tile=Giwa && !bBase ? Giwa->Resolve(*Variant,*Part) : nullptr;
                // The practice river keeps its original mesh, contact
                // slots and material instance. Swap only the water parent.
                const bool bWater=Surface==TEXT("water") || KoopSurfaces::PondWater(*Part);
                if (bWater && bCinematic && !bBase)
                {
                    const FString Name=TEXT("M_V4_water_Front")+KoopSurfaces::LakeKey();
                    Tile=LoadObject<UMaterialInterface>(nullptr,*(AssetRoot+Name+TEXT(".")+Name),nullptr,LOAD_NoWarn);
                }
                auto* Mat = UMaterialInstanceDynamic::Create(Tile ? Tile : Meshes[I]->GetMaterial(0), this);
                if (!Mat) return false;
                Mat->SetScalarParameterValue(TEXT("SurfaceRoughness"), Part->GetNumberField(TEXT("roughness")));
                Mat->SetScalarParameterValue(TEXT("SurfaceMetal"), Part->GetNumberField(TEXT("metal")));
                Mat->SetScalarParameterValue(TEXT("SurfaceSpecular"), Part->GetNumberField(TEXT("specular")));
                if (Surface == TEXT("prop"))
                {
                    if (Part->HasField(TEXT("maps")))
                    {
                        Mat->SetScalarParameterValue(TEXT("NormalScale"), Part->GetNumberField(TEXT("normalScale")));
                        Mat->SetScalarParameterValue(TEXT("Occlusion"), Part->GetNumberField(TEXT("occlusion")));
                        if (bCinematic && !bBase) KoopSurfaces::BindPanes(Mat,*Part);
                    }
                    const auto Glow = VectorField(Part, TEXT("emission"));
                    Mat->SetScalarParameterValue(TEXT("LensR"), Glow.X);
                    Mat->SetScalarParameterValue(TEXT("LensG"), Glow.Y);
                    Mat->SetScalarParameterValue(TEXT("LensB"), Glow.Z);
                }
                if (Surface == TEXT("road"))
                {
                    const auto Meta = Document->GetObjectField(TEXT("metadata"));
                    const FVector Anchor = VectorField(Meta, TEXT("anchor"));
                    Mat->SetVectorParameterValue(TEXT("RoadKilometres"),
                        FLinearColor(float(Anchor.X*.001),float(Anchor.Z*.001),0.f));
                    if (bCinematic) Mat->SetScalarParameterValue(TEXT("RoadDetail"), 1.f);
                }
                if (Slot==6 || (Part->HasField(TEXT("surveyPaint")) && Part->HasField(TEXT("alpha"))))
                    Batch->SetCastShadow(false);
                if (KoopSurfaces::PaperKind(*Part))
                {
                    Batch->SetCastShadow(false);
                    if (KoopLanterns::Plan(Meshes[I])) Batch->ComponentTags.Add(TEXT("PaperStrings"));
                }
                if (bWater)
                {
                    Batch->SetCastShadow(false);
                    const auto Meta=Document->GetObjectField(TEXT("metadata"));
                    if (Meta->HasTypedField<EJson::Array>(TEXT("anchor")))
                    {
                        const FVector Anchor=VectorField(Meta,TEXT("anchor"));
                        Mat->SetVectorParameterValue(TEXT("LakeOrigin"),
                            FLinearColor(KoopLake::Offset(Anchor.X),KoopLake::Offset(Anchor.Z),0.f));
                    }
                    if (Surface==TEXT("water") && ID==TEXT("centre")) RiverMaterials.Add(Mat);
                }
                Batch->SetMaterial(0, Mat);
                if (Giwa && !bBase && !bMap && !Model && !bShowcase && Poses->Num()==1)
                {
                    const FString Plan=KoopEaveAsset::Package(*Giwa,*Variant,*Part);
                    if (!Plan.IsEmpty())
                    {
                        auto Trim=MakeShared<FKoopEaveLayer>();
                        Trim->Bind(this,Batch,Plan,FVector::ZeroVector,false);
                        if (Trim->Caps.IsValid())
                        {
                            Trim->Site=(*Poses)[0];
                            Destination.Add(Trim->Caps.Get());
                            Eaves.Add(Trim);
                        }
                    }
                }
                Dynamic.Add(Mat);
            }
            if (Model) Batch->SetRemoveSwap();
            Batch->RegisterComponent();
            if (Model) Model->Batches[Level].Emplace(Batch);
            else Batch->AddInstances(*Poses, false, true, false);
            KoopLanterns::Place(this,Batch,*Poses,Model!=nullptr,[&](UInstancedStaticMeshComponent* String)
            {
                Destination.Add(String);
                if (Model) Model->Paper.Emplace(String);
            });
            Destination.Add(Batch);
        }
        if (!Model || Level == 0) return true;
    }
    UE_LOG(LogTemp, Error, TEXT("No complete model for %s"), *ID);
    return false;
}

void AKoopController::UpdateLevels(bool bForce)
{
    const APawn* Pawn = GetPawn();
    if (!Pawn || bStudio || Levels.IsEmpty()) return;
    const FVector Eye = Pawn->GetActorLocation();
    if (!bForce && FVector::DistSquared(LastEye, Eye) < 90000.) return;
    LastEye = Eye;
    for (auto& Pair : Levels)
    {
        auto& Model = Pair.Value;
        const auto& Poses = Placements.FindChecked(Pair.Key);
        const bool bInitial = Model.Entries.IsEmpty();
        if (bInitial)
        {
            Model.Entries.SetNum(Poses.Num());
            for (auto& Rows : Model.Owner) Rows.SetNumUninitialized(Poses.Num());
        }
        const bool bDetail = !Model.Batches[1].IsEmpty();
        const bool bUltra = !Model.Batches[2].IsEmpty();
        for (int32 I = 0; I < Poses.Num(); ++I)
        {
            const double Distance = FVector::Distance(Eye, Poses[I].GetLocation());
            const uint8 Previous = Model.Entries[I].Tier;
            const uint8 Tier = KoopDetail::Select(Distance, Previous, bDetail, bUltra, bCinematic);
            if (!bInitial && Tier == Previous) continue;
            const auto Edit = KoopDetail::Reassign(I, Tier, Model.Entries, Model.Owner, Model.Count);
            for (const auto& Piece:Model.Paper) if (Piece.IsValid()) Piece->SetVisibility(Tier==1);
            if (bInitial) continue;
            for (const auto& Part : Model.Batches[Previous])
                if (!Part.IsValid() || !Part->RemoveInstance(Edit.Removed))
                { Fail(TEXT("Cannot remove a detail instance")); return; }
            for (const auto& Part : Model.Batches[Tier])
                if (!Part.IsValid() || Part->AddInstance(Poses[I], true) != Edit.Added)
                { Fail(TEXT("Mismatched detail slots")); return; }
        }
        if (!bInitial) continue;
        // Upload each level once on first load. Later frames touch only movers.
        for (int32 J = 0; J < 3; ++J)
        {
            if (!Model.Count[J]) continue;
            TArray<FTransform> Group;
            Group.Reserve(Model.Count[J]);
            for (int32 K = 0; K < Model.Count[J]; ++K) Group.Add(Poses[Model.Owner[J][K]]);
            for (const auto& Part : Model.Batches[J])
                if (Part.IsValid()) Part->AddInstances(Group, false, true, false);
        }
    }
}

void AKoopController::ToggleModels()
{
    bBase = !bBase;
    Levels.Reset();
    Eaves.Reset();
    for (auto* Set : { &City, &Studio })
        for (int32 I = Set->Num() - 1; I >= 0; --I)
        {
            auto* Batch = (*Set)[I].Get();
            if (!Batch->ComponentHasTag(TEXT("Variant"))) continue;
            if (auto* Mat = Cast<UMaterialInstanceDynamic>(Batch->GetMaterial(0))) Dynamic.Remove(Mat);
            Batch->DestroyComponent();
            Set->RemoveAtSwap(I);
        }
    if (!DrawGroups(true)) { Fail(TEXT("Missing base assets")); return; }
    UpdateView();
}

void AKoopController::SetupLighting()
{
    Sun = NewObject<UDirectionalLightComponent>(this);
    Sun->SetMobility(EComponentMobility::Movable);
    Sun->SetAtmosphereSunLight(true);
    Sun->SetCastShadows(true);
    Sun->RegisterComponent();
    Moon = NewObject<UDirectionalLightComponent>(this);
    Moon->SetMobility(EComponentMobility::Movable);
    Moon->SetAtmosphereSunLight(true);
    Moon->SetAtmosphereSunLightIndex(1);
    Moon->SetCastShadows(bCinematic);
    Moon->SetLightColor(FLinearColor(.57f, .69f, 1.f));
    Moon->RegisterComponent();
    Atmosphere = NewObject<USkyAtmosphereComponent>(this);
    Atmosphere->SetMobility(EComponentMobility::Movable);
    Atmosphere->RegisterComponent();
    Sky = NewObject<USkyLightComponent>(this);
    Sky->SetMobility(EComponentMobility::Movable);
    Sky->SetRealTimeCapture(true);
    Sky->RegisterComponent();
    Haze = NewObject<UExponentialHeightFogComponent>(this);
    Haze->SetMobility(EComponentMobility::Movable);
    Haze->SetFogDensity(.014f);
    Haze->SetVolumetricFog(bCinematic);
    Haze->RegisterComponent();
}

FKoopJson AKoopController::Sequence() const
{
    return Day == 2 ? CustomDay : Document->GetArrayField(TEXT("days"))[Day]->AsObject();
}

FLinearColor AKoopController::AimSun(const FRotator& Rotation, float Intensity, bool bTurn)
{
    if (bTurn) Sun->SetWorldRotation(Rotation);
    Sun->SetIntensity(Intensity);
    // The outward ray carries the strength of this same directional light.
    // Black selects the original finish, including after sunset.
    if (!bCinematic || Intensity <= 0.f) return FLinearColor::Black;
    const FVector Ray = -Rotation.Vector() * FMath::Min(1.f,Intensity/8.f);
    return FLinearColor(Ray.X,Ray.Y,Ray.Z);
}

void AKoopController::TimeChange()
{
    const auto Track = Sequence()->GetObjectField(TEXT("sun"))->GetArrayField(TEXT("track"))[Slot]->AsObject();
    const auto Solar = Track->GetObjectField(TEXT("sun"));
    const auto Lunar = Track->GetObjectField(TEXT("moon"));
    const float Altitude = Solar->GetNumberField(TEXT("alt"));
    const float MoonHeight = Lunar->GetNumberField(TEXT("alt"));
    const float Phase = Track->GetNumberField(TEXT("phase"));
    const float Light = FMath::SmoothStep(-6.f, 7.f, Altitude);
    // The light ray travels away from the source. Engine X is true north.
    const auto Ray = AimSun(bStudio ? FRotator(-34., -25., 0.) :
        FRotator(-Altitude, Solar->GetNumberField(TEXT("az")) + 180., 0.),
        bStudio ? 7.f : 8.f * FMath::SmoothStep(-2.f, 12.f, Altitude));
    Moon->SetWorldRotation(FRotator(-MoonHeight, Lunar->GetNumberField(TEXT("az")) + 180., 0.));
    // Artist exposure for the preview, separate from astronomical directions.
    Sun->SetLightColor(FLinearColor::LerpUsingHSV(
        FLinearColor(1.f, .42f, .18f), FLinearColor(1.f, .93f, .78f), FMath::SmoothStep(0.f, 15.f, Altitude)));
    Moon->SetIntensity(bStudio ? 0.f : .45f * Phase * (1.f - Light) * FMath::SmoothStep(0.f, 12.f, MoonHeight));
    Sky->SetIntensity(FMath::Lerp(.14f, .95f, Light));
    for (const auto& Mat : Dynamic)
    {
        Mat->SetScalarParameterValue(TEXT("Night"), 1.f - Light);
        if (bCinematic) Mat->SetVectorParameterValue(TEXT("RecessSun"),Ray);
    }
    RefreshText();
}

void AKoopController::UpdateView()
{
    for (auto& Mesh : City)
        Mesh->SetVisibility(!bStudio && (bContext || !Mesh->ComponentHasTag(TEXT("Context"))) &&
            (!bBase || !Mesh->ComponentHasTag(TEXT("Banks"))));
    for (auto& Mesh : Studio) Mesh->SetVisibility(bStudio && (Mesh->ComponentHasTag(TEXT("Entrance")) == bEntrance));
    UpdateLevels(true);
    TimeChange();
}

void AKoopController::Shot(int32 View)
{
    APawn* Pawn = GetPawn();
    if (!Pawn) return;
    static const FVector Cameras[] = {
        FVector(-86000, 54300, 21500), FVector(-50000, 31800, 6000),
        FVector(-80000, 58000, 6800), FVector(-33000, 42000, 4300),
    };
    static const FRotator Angles[] = {
        FRotator(-26.4, -29.2, 0), FRotator(-26, -15, 0),
        FRotator(-25, -46, 0), FRotator(-12, 135, 0),
    };
    const FVector Offset = bEntrance ? FVector(-1230, 425, 448) : FVector(-193, 65, 83);
    const FVector Position = bStudio ? LampOrigin + Offset : Cameras[View];
    Focus = LampOrigin + FVector(0, 0, bEntrance ? 260 : 40);
    const FRotator Angle = bStudio ? (Focus - Position).Rotation() : Angles[View];
    Pawn->SetActorEnableCollision(false);
    Pawn->SetActorLocationAndRotation(Position, Angle, false, nullptr, ETeleportType::TeleportPhysics);
    SetControlRotation(Angle);
    if (UFloatingPawnMovement* Movement = Cast<UFloatingPawnMovement>(Pawn->GetMovementComponent()))
    {
        Movement->StopMovementImmediately();
        Movement->MaxSpeed = bStudio ? 65.f : 3200.f;
        Movement->Acceleration = bStudio ? 200.f : 7400.f;
        Movement->Deceleration = bStudio ? 500.f : 12000.f;
    }
    Lens = bStudio ? 45.f : 76.f;
    FOV(Lens);
    bFirstPose = false;
}

void AKoopController::ResetView()
{
    if (bShore)
    {
        ResetThrow();
        FollowThrow(0);
        return;
    }
    Shot(bStudio ? 0 : 1);
}

void AKoopController::ChangeLocation(bool bWrite)
{
    APawn* Pawn = GetPawn();
    if (!Pawn || bStudio || bShore) return;
    const auto Meta = Document->GetObjectField(TEXT("metadata"));
    const auto Origin = Meta->GetObjectField(TEXT("origin"));
    const FVector Anchor = VectorField(Meta, TEXT("anchor"));
    const double Lat = Origin->GetNumberField(TEXT("lat")), Lon = Origin->GetNumberField(TEXT("lon"));
    const double Kx = Origin->GetNumberField(TEXT("kx")), Kz = Origin->GetNumberField(TEXT("kz"));
    const FVector P = Pawn->GetActorLocation();
    NoticeTime = 3;
    if (bWrite)
    {
        const FString Link = FString::Printf(TEXT("%s?lat=%.5f&lon=%.5f"), *Document->GetStringField(TEXT("share")),
            Lat - (Anchor.Z - P.X * .01) / Kz, Lon + (Anchor.X + P.Y * .01) / Kx);
        FPlatformApplicationMisc::ClipboardCopy(*Link);
        Notice = bEnglish ? TEXT("Camera location copied") : TEXT("카메라 위치를 복사했습니다");
        return;
    }
    Notice = bEnglish ? TEXT("Expected a link in this area") : TEXT("번동 안의 위치가 필요합니다");
    FString Link, Before, Query;
    FPlatformApplicationMisc::ClipboardPaste(Link);
    if (Link.Len() > 4096 || !Link.Split(TEXT("?"), &Before, &Query)) return;
    double A = 0, B = 0;
    TArray<FString> Fields;
    Query.ParseIntoArray(Fields, TEXT("&"), true);
    for (const FString& Field : Fields)
    {
        FString Key, Value;
        if (!Field.Split(TEXT("="), &Key, &Value) || !Value.IsNumeric()) continue;
        if (Key == TEXT("lat")) A = FCString::Atod(*Value);
        if (Key == TEXT("lon")) B = FCString::Atod(*Value);
    }
    const double North = Anchor.Z - (Lat - A) * Kz;
    const double East = (B - Lon) * Kx - Anchor.X;
    if (North < -1000.6 || North > .6 || East < -.6 || East > 1000.6) return;
    Pawn->SetActorLocation(FVector(FMath::Clamp(North, -1000., 0.) * 100,
        FMath::Clamp(East, 0., 1000.) * 100, 13500));
    SetControlRotation(FRotator(-52, 0, 0));
    Notice = bEnglish ? TEXT("Moved to shared location") : TEXT("공유한 위치로 이동했습니다");
}

void AKoopController::CalculateDay()
{
    if (LocalRuntime.IsEmpty() || bBusy) return;
    bBusy = true;
    bPlaying = false;
    const FString Arguments = FString::Printf(TEXT("\"%s\" %d %d"), *LocalEntry, StagedDay, StagedWage);
    const TWeakObjectPtr<AKoopController> Weak(this);
    Async(EAsyncExecution::ThreadPool, [Weak, Runtime = LocalRuntime, Arguments]()
    {
        int32 ExitCode = -1;
        FString Result, Errors;
        const bool bStarted = FPlatformProcess::ExecProcess(*Runtime, *Arguments, &ExitCode, &Result, &Errors);
        if (!bStarted || ExitCode != 0) Result.Empty();
        AsyncTask(ENamedThreads::GameThread, [Weak, Text = MoveTemp(Result)]()
        {
            if (Weak.IsValid()) Weak->FinishDay(Text);
        });
    });
    RefreshText();
}

void AKoopController::FinishDay(const FString& Text)
{
    bBusy = false;
    FKoopJson Response;
    if (Text.Len() < 8388608 && ReadJson(Text, Response) && ValidDay(Response) &&
        Response->GetIntegerField(TEXT("offset")) == StagedDay && Response->GetIntegerField(TEXT("wage")) == StagedWage)
    {
        CustomDay = Response;
        Day = 2;
        bAlternative = true;
        Notice = bEnglish ? TEXT("New day ready") : TEXT("새로운 하루를 계산했습니다");
    }
    else Notice = bEnglish ? TEXT("Keeping previous result") : TEXT("계산에 실패해 기존 결과를 유지합니다");
    NoticeTime = 3;
    TimeChange();
}

void AKoopController::Fail(const FString& Reason)
{
    ShowPanelError(Reason);
    bLoaded = false;
    UE_LOG(LogTemp, Error, TEXT("KOOP_FAILED %s"), *Reason);
    if (bVerify || bMeasure || !ReviewDirectory.IsEmpty()) FPlatformMisc::RequestExitWithStatus(false, 2);
}

void AKoopController::RunChecks()
{
    ++CheckedFrames;
    if (bVerify)
    {
        if (CheckedFrames == 12) { bStudio = true; ToggleModels(); ResetView(); }
        if (CheckedFrames == 18) { bEntrance = true; ResetView(); UpdateView(); }
        if (CheckedFrames == 24) { bStudio = false; ToggleModels(); Slot = 37; Day = 1; ResetView(); TimeChange(); }
        if (CheckedFrames == 36)
        {
            if (!GetPawn() || !PlacedCount || !Studio.Num() || !City.Num() ||
                LampTier.IsEmpty() || EntranceTier.IsEmpty() || !PrepareShore())
            {
                Fail(TEXT("Missing scene components"));
                return;
            }
            UE_LOG(LogTemp, Display, TEXT("KOOP_VIEW_OK instances=%d batches=%d light=%s"), PlacedCount, City.Num(), *LampTier);
            FPlatformMisc::RequestExitWithStatus(false, 0);
        }
        return;
    }

    // Use the interval between real ticks rather than simulation time.
    // Attribute the previous frame before changing the camera.
    const double Now = FPlatformTime::Seconds();
    if (MeasureStart == 0.) MeasureStart = LastTick = Now;
    if (LastTick - MeasureStart >= KoopPace::Warm && LastView >= 0)
    {
        FrameTimes.Add((Now - LastTick)*1000.);
        FrameViews.Add(LastView);
    }
    LastTick = Now;
    const double Elapsed = Now - MeasureStart;
    const int32 View = KoopPace::View(Elapsed);
    if (View != LastView)
    {
        LastView = View;
        const int32 Pose = KoopPace::Pose(View);
        Slot = Pose < 4 ? 25 : 37;
        Shot(Pose % 4);
        TimeChange();
    }
    if (Elapsed < KoopPace::End) return;
    FString Csv(TEXT("frame,frame_ms,view\n"));
    for (int32 I = 0; I < FrameTimes.Num(); ++I)
        Csv += FString::Printf(TEXT("%d,%.5f,%d\n"), I, FrameTimes[I], FrameViews[I]);
    const FString Path = FPaths::Combine(FPaths::ProjectSavedDir(), TEXT("KOOP-Frames.csv"));
    if (!FFileHelper::SaveStringToFile(Csv, *Path, FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM))
    {
        Fail(TEXT("Cannot write benchmark"));
        return;
    }
    UE_LOG(LogTemp, Display, TEXT("KOOP_BENCH_OK frames=%d"), FrameTimes.Num());
    bMeasure = false;
    FPlatformMisc::RequestExitWithStatus(false, 0);
}

bool AKoopController::TickRealtime(bool bFresh,int32& Primary,float& GpuMs)
{
    Realtime->Tick(bFresh,Primary,GpuMs);
    return Primary>0;
}

void AKoopController::PlayerTick(float DeltaSeconds)
{
    Super::PlayerTick(DeltaSeconds);
    if (Realtime && (PresentationFrames==11 || (PresentationFrames>=12 && !Live.IsValid())))
    {
        int32 Percent;
        float GPU;
        const auto* Client=GetWorld()->GetGameViewport();
        TickRealtime(Client && Client->Viewport && Client->Viewport->HasFocus(),Percent,GPU);
    }
    // ExecCmds and device profiles can override one another during startup.
    // Report the viewport and applied values once, after the first frames.
    if (bCinematic && PresentationFrames < 12 && ++PresentationFrames == 12)
    {
        int32 Width = 0, Height = 0;
        GetViewportSize(Width,Height);
        UE_LOG(LogTemp,Display,TEXT("KOOP_VIEWPORT %dx%d"),Width,Height);
        for (const TCHAR* Name : {TEXT("sg.ViewDistanceQuality"),TEXT("sg.AntiAliasingQuality"),
             TEXT("sg.ShadowQuality"),TEXT("sg.GlobalIlluminationQuality"),TEXT("sg.ReflectionQuality"),
             TEXT("sg.PostProcessQuality"),TEXT("sg.TextureQuality"),TEXT("sg.EffectsQuality"),
             TEXT("sg.FoliageQuality"),TEXT("sg.ShadingQuality"),TEXT("r.MaxAnisotropy"),
             TEXT("r.Nanite.MaxPixelsPerEdge"),TEXT("r.DynamicRes.OperationMode"),
             TEXT("r.ScreenPercentage"),TEXT("r.VSync"),TEXT("t.MaxFPS")})
            if (auto* Var = IConsoleManager::Get().FindConsoleVariable(Name))
                UE_LOG(LogTemp,Display,TEXT("KOOP_CVAR %s=%.6f"),Name,Var->GetFloat());
    }
    if (Live.IsValid()) { TickLocalGame(); return; }
    if (!bLoaded || !IsLocalController()) return;
    if (bFirstPose) ResetView();
    UpdateLevels();
    if (!bStudio && !Eaves.IsEmpty())
    {
        FVector Eye;
        FRotator Rotation;
        GetPlayerViewPoint(Eye,Rotation);
        for (const auto& Trim:Eaves) Trim->Draw(Eye);
    }
    if (!ReviewDirectory.IsEmpty()) { RunReview(); return; }
    if (bVerify || bMeasure) { RunChecks(); return; }

    if (NoticeTime > 0 && (NoticeTime -= DeltaSeconds) <= 0) RefreshText();
    const bool bControl = IsInputKeyDown(EKeys::LeftControl) || IsInputKeyDown(EKeys::RightControl);
    auto Press = [this](FKey Key){ return WasInputKeyJustPressed(Key); };
    using A = KoopOverlay::Action;
    if (Press(EKeys::F1)) PanelAction(A::Hide);
    if (!bShowMouseCursor && IsInputKeyDown(EKeys::LeftMouseButton))
    {
        float DX = 0.f, DY = 0.f;
        GetInputMouseDelta(DX, DY);
        Look(DX, -DY);
    }
    if (Press(EKeys::L)) PanelAction(A::Language);
    if (Press(EKeys::R)) PanelAction(A::Reset);
    if (Press(EKeys::Four)) PanelAction(A::River);
    if (Press(EKeys::One) || Press(EKeys::Escape)) PanelAction(A::Explore);
    if (Press(EKeys::Two)) PanelAction(A::Inspect);
    if (Press(EKeys::Three)) PanelAction(A::Inspect, 1);
    if (bShore)
    {
        if (Press(EKeys::K) || Press(EKeys::SpaceBar)) PanelAction(A::Charge);
        if (Press(EKeys::J)) PanelAction(A::Replay);
        FollowThrow(DeltaSeconds);
    }
    if (Press(EKeys::M)) PanelAction(bBase ? A::Auto : A::Base);
    if (bControl && (Press(EKeys::C) || Press(EKeys::V)))
    {
        PanelAction(Press(EKeys::C) ? A::Copy : A::Paste);
        return;
    }
    if (Press(EKeys::C))
    {
        bContext = !bContext;
        if (bContext && !City.ContainsByPredicate([](const auto& Mesh){ return Mesh->ComponentHasTag(TEXT("Context")); }))
            for (const auto& Group : Document->GetArrayField(TEXT("groups")))
                if (Group->AsObject()->GetStringField(TEXT("id")) == TEXT("context") && !DrawGroup(Group->AsObject()))
                { Fail(TEXT("Missing surrounding tiles")); return; }
        UpdateView();
    }
    if (Press(EKeys::Tab)) PanelAction(A::Resident);
    if (Press(EKeys::P)) PanelAction(A::Play);
    if (Press(EKeys::H)) PanelAction(Day == 1 ? A::Weekday : A::Holiday);
    if (Press(EKeys::V)) PanelAction(A::Policy);
    if (Press(EKeys::Left) || Press(EKeys::Right))
        PanelAction(A::Seek, (Slot + (Press(EKeys::Right) ? 1 : 47)) % 48);
    if (Press(EKeys::N)) PanelAction(A::Later);
    if (Press(EKeys::B)) PanelAction(A::Earlier);
    if (Press(EKeys::Equals)) PanelAction(A::Increase);
    if (Press(EKeys::Hyphen)) PanelAction(A::Decrease);
    if (Press(EKeys::Enter)) PanelAction(A::Calculate);
    if (bPlaying && (Playback += DeltaSeconds) >= .9f)
    {
        Playback -= .9f;
        Slot = (Slot + 1) % 48;
        TimeChange();
    }
}
