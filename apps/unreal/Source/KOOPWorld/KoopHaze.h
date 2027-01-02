#pragma once

#include "Components/ExponentialHeightFogComponent.h"
#include "Public/KoopVisibility.h"

// Reuse the scene's one height fog and its shadowed volumetric pass.
class FKoopHaze
{
    KoopVisibility::Profile Applied{};
    bool bApplied=false;

public:
    void Update(UExponentialHeightFogComponent& Fog,const KoopVisibility::Sight& Sight,float EyeCm,
                float Daylight,bool bUseSource,float Fallback)
    {
        if (!bUseSource || !Sight.Valid())
        {
            if (bApplied)
            {
                const auto* Base=GetDefault<UExponentialHeightFogComponent>();
                Fog.SetStartDistance(Base->StartDistance);
                Fog.SetFogHeightFalloff(Base->FogHeightFalloff);
                Fog.SetFogInscatteringColor(Base->FogInscatteringLuminance);
                Fog.SetDirectionalInscatteringColor(Base->DirectionalInscatteringLuminance);
                Fog.SetDirectionalInscatteringStartDistance(Base->DirectionalInscatteringStartDistance);
                Fog.SetDirectionalInscatteringExponent(Base->DirectionalInscatteringExponent);
                Fog.SetVolumetricFogAlbedo(Base->VolumetricFogAlbedo);
                bApplied=false;
            }
            Fog.SetFogDensity(Fallback);
            return;
        }
        const auto Next=KoopVisibility::Fit(Sight,EyeCm,Daylight);
        if (bApplied && Applied.Similar(Next)) return;
        Applied=Next;
        bApplied=true;
        const FLinearColor Tint(Next.R,Next.G,Next.B);
        Fog.SetFogDensity(Next.Density);
        Fog.SetStartDistance(Next.StartCm);
        Fog.SetFogHeightFalloff(Next.Falloff);
        Fog.SetFogInscatteringColor(Tint);
        Fog.SetDirectionalInscatteringStartDistance(Next.StartCm);
        Fog.SetDirectionalInscatteringExponent(6.f);
        Fog.SetDirectionalInscatteringColor(FLinearColor(.9f*Next.Sun*Next.R,.82f*Next.Sun*Next.G,.69f*Next.Sun*Next.B));
        // Keep sky brightness out of the albedo. Volumetric lighting already
        // responds to the sun, lightning and lamps. Tint only the scatterers.
        const float Peak=FMath::Max3(Next.R,Next.G,Next.B);
        const float K=.39f/FMath::Max(Peak,.035f);
        Fog.SetVolumetricFogAlbedo(FLinearColor(.55f+K*Next.R,.55f+K*Next.G,.55f+K*Next.B).ToFColor(true));
    }
};
