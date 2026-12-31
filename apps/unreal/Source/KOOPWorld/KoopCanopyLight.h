#pragma once

#include "CoreMinimal.h"
#include "Components/SpotLightComponent.h"
#include "KoopCanopy.h"
#include "KoopLandmark.h"
#include "KoopLanternLayer.h"

// One per loaded paper canopy. Components are children of the same batch
// as the slips, so rebasing does not move light relative to the rig.
struct FKoopCanopyLight
{
    struct FBeam
    {
        TWeakObjectPtr<USpotLightComponent> Light;
        int32 Group=INDEX_NONE;
        float Last=-1.f;
        FLinearColor Paint=FLinearColor::Black;
    };
    FBeam Beams[KoopCanopy::Limit];
    TWeakObjectPtr<UInstancedStaticMeshComponent> Anchor;
    FTransform Site=FTransform::Identity;
    KoopLandmark::Light Source;
    bool bMounted=false;

    void Clear()
    {
        if (!bMounted) return;
        for (auto& Beam:Beams)
        {
            if (auto* Point=Beam.Light.Get()) Point->DestroyComponent();
            Beam=FBeam{};
        }
        bMounted=false;
    }

    void Tick(AActor* Owner,const FVector& Eye,uint32 Phase,float Night,bool bEnabled)
    {
        const auto Ramp=Source.At(Phase);
        const FLinearColor Colour(Ramp.R,Ramp.G,Ramp.B);
        const float Energy=FMath::Max3(Ramp.R,Ramp.G,Ramp.B);
        const float Gain=Energy*(Phase<3u?1.f:Night);
        auto* Batch=Anchor.Get();
        if (!bEnabled || !(Gain>.001f) || !Batch || !Batch->IsVisible()) { Clear(); return; }
        const auto* Plan=KoopLanterns::Plan(Batch->GetStaticMesh());
        if (!Plan || Plan->Pools.IsEmpty()) { Clear(); return; }
        const FVector Local=Site.InverseTransformPosition(Batch->GetComponentTransform().InverseTransformPosition(Eye));
        const FLinearColor Hue=Colour*(1.f/Energy);
        uint32 Mask=0;
        bool bNear=false;
        for (int32 I=0;I<Plan->Pools.Num();++I)
        {
            const auto& Pool=Plan->Pools[I];
            const auto& Grid=Pool.Grid;
            const double Weight=KoopCanopy::Cell::Weight(Grid.X,Grid.Y,Pool.Centre.Z,Local.X,Local.Y,Local.Z);
            // A little retention outside the visible range avoids creation
            // churn when walking back and forth along a canopy boundary.
            if (!bNear) bNear=FVector::DistSquared(Local,Pool.Centre)<FMath::Square(2400.);
            if (!(Weight>0.)) continue;
            const int32 Slot=KoopCanopy::Cell::Slot(Grid.X,Grid.Y);
            const uint32 Bit=1u<<Slot;
            const float Drive=float(Weight)*Pool.Peak*Gain;
            if ((Mask&Bit) || !(Drive>.025f) || !(Pool.Dye.GetLuminance()>.0001f)) continue;
            Mask|=Bit;
            auto& Beam=Beams[Slot];
            auto* Light=Beam.Light.Get();
            if (!Light)
            {
                Light=NewObject<USpotLightComponent>(Owner);
                Owner->AddInstanceComponent(Light);
                Light->SetMobility(EComponentMobility::Movable);
                Light->SetupAttachment(Batch);
                Light->SetCastShadows(false);
                Light->SetIntensityUnits(ELightUnits::Candelas);
                Light->SetSourceRadius(39.f);
                Light->SetAttenuationRadius(KoopCanopy::Reach);
                Light->SetInnerConeAngle(24.f);
                Light->SetOuterConeAngle(68.f);
                Light->SetVolumetricScatteringIntensity(0.f);
                Light->SetIndirectLightingIntensity(0.f);
                Beam=FBeam{};
                Beam.Light=Light;
                bMounted=true;
            }
            const bool bNewGroup=Beam.Group!=I;
            if (bNewGroup)
            {
                Light->SetRelativeLocationAndRotation(Site.TransformPosition(Pool.Centre),
                    Site.TransformVectorNoScale(-FVector::UpVector).Rotation());
                Beam.Group=I;
            }
            const FLinearColor Tint=Pool.Dye*Hue;
            if (bNewGroup || !Beam.Paint.Equals(Tint,.0001f))
            {
                Light->SetLightColor(Tint);
                Beam.Paint=Tint;
            }
            if (!FMath::IsNearlyEqual(Drive,Beam.Last,.02f))
            {
                Light->SetIntensity(Drive);
                Beam.Last=Drive;
            }
            if (!Light->IsRegistered()) Light->RegisterComponent();
            if (!Light->IsVisible()) Light->SetVisibility(true);
        }
        if (!bNear && !Mask) { Clear(); return; }
        for (int32 I=0;I<KoopCanopy::Limit;++I)
        {
            if (Mask&(1u<<I)) continue;
            if (auto* Lamp=Beams[I].Light.Get()) if (Lamp->IsVisible()) Lamp->SetVisibility(false);
        }
    }
};
