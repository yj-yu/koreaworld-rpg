#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/PlayerController.h"
#include "KoopDetail.h"
#include "KoopGameMode.generated.h"

class FJsonObject;
class UDirectionalLightComponent;
class UExponentialHeightFogComponent;
class UInstancedStaticMeshComponent;
class UMaterialInstanceDynamic;
class UPostProcessComponent;
class USkyAtmosphereComponent;
class USkyLightComponent;
class UStaticMeshComponent;
class UVolumetricCloudComponent;
class SKoopPanel;
struct FKoopGiwa;
struct FKoopEaveLayer;
struct FKoopLiveView;
struct FKoopRealtimeView;
namespace KoopOverlay { enum class Action : unsigned char; }

// Non-owning references. City owns all registered mesh components.
struct FKoopModelLevels
{
    TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> Batches[3];
    TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> Paper;
    TArray<KoopDetail::Entry> Entries;
    TArray<int32> Owner[3];
    int Count[3] = {};
};

UCLASS()
class KOOPWORLD_API AKoopGameMode final : public AGameModeBase
{
    GENERATED_BODY()
public:
    AKoopGameMode();
};

UCLASS()
class KOOPWORLD_API AKoopController final : public APlayerController
{
    GENERATED_BODY()
public:
    virtual void BeginPlay() override;
    virtual void PlayerTick(float DeltaSeconds) override;
    virtual void EndPlay(const EEndPlayReason::Type EndPlayReason) override;

private:
    UPROPERTY(Transient) TObjectPtr<UInstancedStaticMeshComponent> Stone;
    UPROPERTY(Transient) TObjectPtr<UInstancedStaticMeshComponent> Drops;
    UPROPERTY(Transient) TObjectPtr<UDirectionalLightComponent> Sun;
    UPROPERTY(Transient) TObjectPtr<UDirectionalLightComponent> Moon;
    UPROPERTY(Transient) TObjectPtr<UDirectionalLightComponent> SkyFill;
    UPROPERTY(Transient) TObjectPtr<UStaticMeshComponent> NightDome;
    UPROPERTY(Transient) TObjectPtr<UMaterialInstanceDynamic> NightMaterial;
    UPROPERTY(Transient) TObjectPtr<USkyLightComponent> Sky;
    UPROPERTY(Transient) TObjectPtr<USkyAtmosphereComponent> Atmosphere;
    UPROPERTY(Transient) TObjectPtr<UVolumetricCloudComponent> Clouds;
    UPROPERTY(Transient) TObjectPtr<UMaterialInstanceDynamic> CloudLayer;
    float LastCloudCover = -1.f;
    float LastCloudDensity = -1.f;
    UPROPERTY(Transient) TObjectPtr<UExponentialHeightFogComponent> Haze;
    UPROPERTY(Transient) TObjectPtr<UPostProcessComponent> Exterior;
    UPROPERTY(Transient) TArray<TObjectPtr<UInstancedStaticMeshComponent>> City;
    UPROPERTY(Transient) TArray<TObjectPtr<UInstancedStaticMeshComponent>> Studio;
    UPROPERTY(Transient) TArray<TObjectPtr<UMaterialInstanceDynamic>> Dynamic;

    UPROPERTY(Transient) TArray<TObjectPtr<UMaterialInstanceDynamic>> RiverMaterials;

    TSharedPtr<FJsonObject> Document;
    TSharedPtr<FKoopGiwa> Giwa;
    TArray<TSharedPtr<FKoopEaveLayer>> Eaves;
    TSharedPtr<FKoopLiveView> Live;
    TSharedPtr<FKoopRealtimeView> Realtime;
    bool bCinematic = false;
    uint8 PresentationFrames = 0;
    bool LinkLocalGame();
    void TickLocalGame();
    bool TickRealtime(bool bFresh,int32& Primary,float& GpuMs);
    void DisconnectLocalGame();
    TSharedPtr<FJsonObject> CustomDay;
    friend class SKoopPanel;
    TSharedPtr<SKoopPanel> Panel;
    TMap<FString, TArray<FTransform>> Placements;
    TArray<double> FrameTimes;
    FString ReviewDirectory;
    FString ReviewPath;
    double ReviewStart = 0;
    FString Notice;
    FString LocalRuntime;
    FString LocalEntry;
    TArray<uint8> SkipTable;
    TArray<FVector4> Contacts;
    FVector Focus = FVector::ZeroVector;
    FVector Shore = FVector::ZeroVector;
    FVector Aim = FVector::ForwardVector;
    double Gravity = 981.;
    double WindLimit = 6.;
    double Wind = -1.;
    double Flight = -1.;
    float TextInterval = 0;
    int32 Best = 0;
    int32 Throws = 0;
    bool bShore = false;
    TMap<FString, FKoopModelLevels> Levels;
    FVector LastEye = FVector::ZeroVector;
    FString LampTier;
    FString EntranceTier;
    float Lens = 76;
    bool bLab = false;
    float NoticeTime = 0;
    float Playback = 0;
    TArray<int32> FrameViews;
    double MeasureStart = 0;
    double LastTick = 0;
    int32 Slot = 25;
    int32 Day = 0;
    int32 Person = 0;
    int32 StagedDay = 0;
    int32 StagedWage = 12000;
    int32 PlacedCount = 0;
    int32 CheckedFrames = 0;
    int32 LastView = -1;
    bool bAlternative = false;
    bool bStudio = false;
    bool bEntrance = false;
    bool bBase = false;
    bool bContext = true;
    bool bPlaying = false;
    bool bLoaded = false;
    bool bEnglish = false;
    bool bBusy = false;
    bool bVerify = false;
    bool bMeasure = false;
    bool bFirstPose = true;

    bool LoadWorld();
    bool DrawGroups(bool bModelsOnly);
    bool DrawGroup(const TSharedPtr<FJsonObject>& Group, bool bShowcase = false);
    void UpdateLevels(bool bForce = false);
    bool PrepareShore();
    void ResetThrow();
    void UpdateRipples();
    void Toss(bool bReplay);
    void FollowThrow(float DeltaSeconds);
    void SetupLighting();
    void UpdateExterior(float Altitude, float Cloud, float Dust, bool bOutside, float Phase, float CityGlow);
    FLinearColor AimSun(const FRotator& Rotation, float Intensity, bool bTurn=true);
    float DirectLight(float Altitude) const;
    float SkyLightLevel(float Daylight,float Cloud) const;
    void UpdateView();
    void TimeChange();
    void ResetView();
    void Shot(int32 View);
    void ToggleModels();
    void CreatePanel();
    void PanelAction(KoopOverlay::Action Key, int32 Index = 0);
    void ShowPanelError(const FString& Message);
    void Look(float X, float Y);
    void RefreshText();
    void ChangeLocation(bool bWrite);
    void CalculateDay();
    void FinishDay(const FString& Text);
    void RunReview();
    void RunChecks();
    void Fail(const FString& Reason);
    TSharedPtr<FJsonObject> Sequence() const;
};
