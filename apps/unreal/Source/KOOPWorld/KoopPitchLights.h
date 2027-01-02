#pragma once

#include "CoreMinimal.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/SpotLightComponent.h"
#include "Dom/JsonObject.h"
#include "GameFramework/Actor.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "KoopLandmark.h"
#include "KoopPitch.h"

// A bank belongs to the original stadium, never to the camera. Lighting
// channel 1 is reserved for opaque pitch receivers, outside the street
// shadow budget. A missing rig always leaves the painted night field.
struct FKoopPitchLights
{
    struct FBank
    {
        FVector At,Aim;
        FLinearColor Color;
        float Area=0.f;
        TWeakObjectPtr<USpotLightComponent> Spot;
    };
    TArray<FBank> Banks;
    TWeakObjectPtr<UMaterialInstanceDynamic> Field;
    KoopLandmark::Light Source;
    double Response=0.;
    float Previous=-1.f;
    bool bWarm=false;

    template<typename Reader>
    bool Read(const FJsonObject& Tier,Reader Vector)
    {
        const TArray<TSharedPtr<FJsonValue>>* Rows=nullptr;
        if (!Tier.TryGetArrayField(TEXT("pitchLights"),Rows) || Rows->IsEmpty() ||
            Rows->Num()>int32(KoopPitch::MaxBanks)) return false;
        TArray<FBank> Found;
        double Total=0.;
        for (const auto& Value:*Rows)
        {
            const auto Row=Value->AsObject();
            FBank Bank;
            FVector Tint;
            double Area;
            if (!Row.IsValid() || !Vector(Row,TEXT("at"),Bank.At) || !Vector(Row,TEXT("aim"),Bank.Aim)
                || !Vector(Row,TEXT("color"),Tint) || !Row->TryGetNumberField(TEXT("area"),Area)
                || Bank.At.GetAbsMax()>=20000. || FMath::Abs(Bank.Aim.SizeSquared()-1.)>=.0001
                || Tint.GetMin()<0. || Tint.GetMax()>1.) return false;
            for (const auto& Prior:Found) if (Bank.At.Equals(Prior.At,1.)) return false;
            const double Luma=.2126*Tint.X+.7152*Tint.Y+.0722*Tint.Z;
            const double Contribution=KoopPitch::Response(Area,Bank.At.Z,-Bank.Aim.Z,Luma);
            if (Contribution<=0.) return false;
            Total+=Contribution;
            Bank.Area=float(Area);
            Bank.Color=FLinearColor(float(Tint.X),float(Tint.Y),float(Tint.Z));
            Found.Add(Bank);
        }
        Banks=MoveTemp(Found);
        Response=Total;
        return true;
    }

    void Clear()
    {
        for (auto& Bank:Banks)
        {
            if (Bank.Spot.IsValid()) Bank.Spot->DestroyComponent();
            Bank.Spot.Reset();
        }
        bWarm=false;
        Previous=-1.f;
    }

    void Stop(uint32 Phase,float Night)
    {
        if (!bWarm) return;
        if (auto* Mat=Field.Get()) Mat->SetScalarParameterValue(TEXT("Night"),Phase<3u ? 1.f : Night);
        Clear();
    }

    void Mount(AActor* Owner,UInstancedStaticMeshComponent* Batch,const FTransform& Site)
    {
        for (auto& Bank:Banks)
        {
            auto* Light=NewObject<USpotLightComponent>(Owner);
            Owner->AddInstanceComponent(Light);
            Light->SetMobility(EComponentMobility::Movable);
            Light->SetupAttachment(Batch);
            Light->SetRelativeLocationAndRotation(Site.TransformPosition(Bank.At),
                Site.TransformVectorNoScale(Bank.Aim).Rotation());
            Light->SetLightingChannels(false,true,false);
            Light->SetCastShadows(false);
            Light->SetIntensityUnits(ELightUnits::Candelas);
            Light->SetSourceRadius(50.f*FMath::Sqrt(Bank.Area));
            Light->SetAttenuationRadius(float(KoopPitch::Reach));
            Light->SetInnerConeAngle(22.f);
            Light->SetOuterConeAngle(55.f);
            Light->SetVolumetricScatteringIntensity(0.f);
            Light->SetLightColor(Bank.Color);
            Light->SetIntensity(0.f);
            Light->RegisterComponent();
            Bank.Spot=Light;
        }
        bWarm=true;
    }

    void Tick(AActor* Owner,UInstancedStaticMeshComponent* Batch,const FTransform& Site,
              const FVector& Eye,uint32 Phase,float Night,bool bEnabled)
    {
        auto* Mat=Field.Get();
        if (!Mat || !Batch || Banks.IsEmpty()) { if (bWarm) Clear(); return; }
        const FVector Local=Site.InverseTransformPosition(Batch->GetComponentTransform().InverseTransformPosition(Eye));
        const double Distance=Local.Size();
        const auto Tint=Source.At(Phase);
        const float Original=Phase<3u ? 1.f : Night;
        const float Energy=(.2126f*Tint.R+.7152f*Tint.G+.0722f*Tint.B)*
            FMath::Lerp(KoopPitch::MinimumLens,1.f,Original);
        if (!bEnabled || Phase>=3u || Energy<=.001f || !KoopPitch::Warm(Distance,bWarm))
        {
            Stop(Phase,Night);
            return;
        }
        if (!bWarm) Mount(Owner,Batch,Site);
        const float Blend=KoopPitch::Blend(Distance);
        const float Drive=KoopPitch::Drive(Response,Energy,Blend);
        if (Drive==Previous) return;
        Previous=Drive;
        for (auto& Bank:Banks)
            if (auto* Light=Bank.Spot.Get()) Light->SetIntensity(Drive*Bank.Area);
        Mat->SetScalarParameterValue(TEXT("Night"),KoopPitch::FieldNight(Original,Blend));
    }
};
