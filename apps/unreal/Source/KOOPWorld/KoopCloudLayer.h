#pragma once
#include "KoopCloudFlow.h"
#include "KoopCloudAssets.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/VolumetricCloudComponent.h"
#include "GameFramework/Actor.h"
#include "Materials/MaterialInstanceDynamic.h"

namespace KoopClouds
{
class Layer
{
    Flow Wind;
    TWeakObjectPtr<UVolumetricCloudComponent> Bank;
    TWeakObjectPtr<UMaterialInstanceDynamic> Vapour;
    FLinearColor Last=FLinearColor::Black;
public:
    void Open(AActor* Owner,UDirectionalLightComponent* Sun,bool Fast)
    {
        const FString Name=MaterialName(),Path=TEXT("/Game/KOOP/Generated/V4/")+Name;
        auto* Parent=LoadObject<UMaterialInterface>(nullptr,*(Path+TEXT(".")+Name),nullptr,LOAD_NoWarn);
        if (!Sun || !Parent) return;
        auto* Sky=NewObject<UVolumetricCloudComponent>(Owner);
        auto* Material=UMaterialInstanceDynamic::Create(Parent,Sky);
        if (!Material) return;
        // Match the height envelope in KoopCloudMaterial. All tracing
        // distances on the component are in km. No second sky light.
        Sky->SetLayerBottomAltitude(1.55f);
        Sky->SetLayerHeight(2.4f);
        Sky->SetTracingMaxDistance(Fast ? 20.f : 36.f);
        Sky->SetViewSampleCountScale(Fast ? .65f : 1.25f);
        Sky->SetReflectionViewSampleCountScale(Fast ? .25f : .5f);
        Sky->SetShadowViewSampleCountScale(Fast ? .25f : .5f);
        Sky->SetShadowReflectionViewSampleCountScale(.25f);
        Sky->SetStopTracingTransmittanceThreshold(Fast ? .04f : .018f);
        Sky->SetSkyLightCloudBottomOcclusion(.32f);
        if (Fast) Material->SetScalarParameterValue(TEXT("CloudErosion"),0.f);
        Sky->SetMaterial(Material);
        Sky->SetVisibility(false);
        Sky->RegisterComponent();
        Bank=Sky;
        Vapour=Material;

        // Keep the shared overcast attenuation in the live sun rig.
        // A low contrast cloud map adds local penumbrae on the streets.
        Sun->bCastCloudShadows=true;
        Sun->CloudShadowExtent=14.f;
        Sun->CloudShadowMapResolutionScale=Fast ? .75f : 1.5f;
        Sun->CloudShadowRaySampleCountScale=Fast ? .5f : 1.f;
        Sun->CloudShadowOnSurfaceStrength=.34f;
        Sun->CloudShadowOnAtmosphereStrength=.58f;
        Sun->MarkRenderStateDirty();
    }

    void Reset()
    {
        if (auto* Sky=Bank.Get()) Sky->SetVisibility(false);
        Wind={};
    }

    void Apply(const KoopLive::Frame& F,double Now,float Cover,bool Outside)
    {
        auto* Sky=Bank.Get();
        auto* Material=Vapour.Get();
        if (!Sky || !Material) return;
        const bool WasVisible=Wind.Visible;
        const auto At=Wind.Follow(F,Now,Cover,Outside);
        if (Wind.Visible)
        {
            const FLinearColor Next(At.NorthMetres,At.EastMetres,At.Cover);
            if (Last!=Next)
            {
                Material->SetVectorParameterValue(TEXT("WindAndCover"),Next);
                Last=Next;
            }
        }
        if (WasVisible!=Wind.Visible) Sky->SetVisibility(Wind.Visible);
    }
};
}
