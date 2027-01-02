#pragma once
#include "KoopShopLight.h"
#include "Components/SpotLightComponent.h"
#include "GameFramework/Actor.h"

namespace KoopShop
{
struct FLayer
{
    Plan Selection;
    TArray<TWeakObjectPtr<USpotLightComponent>> Pool;
    int32 Active=0;

    void Hide(int32 From=0)
    {
        for (int32 I=From;I<Active;++I)
            if (auto* Spot=Pool[I].Get()) Spot->SetVisibility(false);
        Active=From;
    }
    void Release()
    {
        for (auto& Part:Pool) if (auto* Spot=Part.Get()) Spot->DestroyComponent();
        Pool.Empty();
        Active=0;
    }
    void Draw(AActor* Owner,float Candela)
    {
        const int32 Used=Selection.Present([&](int Slot,const Emitter& Source)
        {
            if (Slot==Pool.Num()) Pool.AddDefaulted();
            auto* Spot=Pool[Slot].Get();
            const bool bNew=!Spot;
            if (bNew)
            {
                Spot=NewObject<USpotLightComponent>(Owner);
                Owner->AddInstanceComponent(Spot);
                Spot->SetMobility(EComponentMobility::Movable);
                Spot->SetIntensityUnits(ELightUnits::Candelas);
                Spot->SetCastShadows(false);
                Spot->SetVolumetricScatteringIntensity(0.f);
                Spot->SetInnerConeAngle(15.f);
                Spot->SetOuterConeAngle(Cone);
                Spot->SetSourceRadius(14.f);
                Spot->SetSoftSourceRadius(34.f);
                Pool[Slot]=Spot;
            }
            const float Yaw=FMath::RadiansToDegrees(FMath::Atan2(Source.NY,Source.NX));
            Spot->SetWorldLocationAndRotation(FVector(Source.X,Source.Y,Source.Z),FRotator(-Pitch,Yaw,0));
            Spot->SetAttenuationRadius(Source.Range);
            // Same continuous warm-to-neutral lamp as the rendered pane.
            Spot->SetLightColor(FLinearColor(1.f,.78f+.156f*Source.Tint,.53f+.343f*Source.Tint));
            // Skylight and emissive panes also contribute to the pavement.
            Spot->SetIntensity(Candela*Source.Power);
            Spot->SetVisibility(true);
            if (bNew) Spot->RegisterComponent();
        });
        Hide(Used);
    }
};
}
