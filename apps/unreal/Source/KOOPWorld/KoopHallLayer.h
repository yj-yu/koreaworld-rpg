#pragma once

#include "CoreMinimal.h"
#include "KoopSeatLayer.h"
#include "KoopSurfaces.h"
#include "Components/SpotLightComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/AssetManager.h"
#include "Engine/StreamableManager.h"
#include "GameFramework/Actor.h"

// The hall follows the life of the original gate. Keep its packages
// warm near the entrance, with no actors or lights on the street.
struct FKoopHallLayer
{
    static const TCHAR* Id() { return TEXT("halls/gocheok-dome"); }
    TWeakObjectPtr<UInstancedStaticMeshComponent> Exterior;
    TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> Parts;
    FKoopSeatLayer Stand;
    struct FBank
    {
        FVector At,Direction;
        TWeakObjectPtr<USpotLightComponent> Spot;
    };
    TArray<FBank> Banks;
    FVector Origin=FVector::ZeroVector;
    TSharedPtr<FStreamableHandle> Pending;
    bool bFailed=false;

    bool Near(const FVector& Eye) const
    {
        FTransform Site;
        const auto* Gate=Exterior.Get();
        return Gate && Gate->GetInstanceCount() && Gate->GetInstanceTransform(0,Site,true) &&
            FVector::DistSquared(Eye,Site.GetLocation())<FMath::Square(Pending.IsValid()?20000.:16500.);
    }

    bool Ready(const TSharedPtr<FJsonObject>& Tier)
    {
        if (bFailed) return false;
        if (!Pending)
        {
            TSet<FSoftObjectPath> Paths;
            for (const auto& Row:Tier->GetArrayField(TEXT("parts")))
            {
                const FString Package=KoopSurfaces::PartPackage(*Row->AsObject());
                if (Package.IsEmpty()) { bFailed=true; return false; }
                Paths.Add(FSoftObjectPath(Package+TEXT(".")+FPaths::GetCleanFilename(Package)));
            }
            if (!Paths.IsEmpty())
                Pending=UAssetManager::GetStreamableManager().RequestAsyncLoad(Paths.Array());
            if (!Pending) { bFailed=true; return false; }
        }
        return Pending->HasLoadCompleted();
    }

    void Place(const FVector& At)
    {
        if (Origin.Equals(At,.001)) return;
        Origin=At;
        for (auto& Part:Parts) if (Part.IsValid()) Part->SetWorldLocation(At);
        for (auto& Bank:Banks) if (Bank.Spot.IsValid()) Bank.Spot->SetWorldLocation(At+Bank.At);
    }

    void Illuminate(AActor* Owner,float Ambient)
    {
        // Approximate the contribution of each sector in the same light
        // range as the local room. No per-seat lights or outdoor shadows.
        for (auto& Bank:Banks)
        {
            auto* Light=NewObject<USpotLightComponent>(Owner);
            Owner->AddInstanceComponent(Light);
            Light->SetMobility(EComponentMobility::Movable);
            Light->SetCastShadows(false);
            Light->SetIntensityUnits(ELightUnits::Candelas);
            Light->SetSourceRadius(135.f);
            Light->SetAttenuationRadius(15200.f);
            Light->SetInnerConeAngle(23.f);
            Light->SetOuterConeAngle(66.f);
            Light->SetVolumetricScatteringIntensity(0.f);
            Light->SetLightColor(FLinearColor(.88f,.94f,1.f));
            Light->SetIntensity(1850.f*Ambient);
            Light->SetWorldLocationAndRotation(Origin+Bank.At,Bank.Direction.Rotation());
            Light->RegisterComponent();
            Bank.Spot=Light;
        }
    }

    void Leave()
    {
        for (auto& Part:Parts) if (Part.IsValid()) Part->DestroyComponent();
        for (auto& Bank:Banks) if (Bank.Spot.IsValid()) Bank.Spot->DestroyComponent();
        Parts.Reset();
        Banks.Reset();
        Stand=FKoopSeatLayer{};
    }

    void Release()
    {
        Leave();
        if (Pending && !Pending->HasLoadCompleted()) Pending->CancelHandle();
        Pending.Reset();
        bFailed=false;
    }
};
