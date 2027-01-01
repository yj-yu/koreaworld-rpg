#pragma once

#include "Components/InstancedStaticMeshComponent.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "KoopSiteSeason.h"
#include "KoopSurfaces.h"

// Tiles own every batch. HiddenInGame follows the original site independently
// of SetVisibility, which belongs to tile staging and indoor transitions.
struct FKoopSiteSeasonLayer
{
    struct FOwner
    {
        TWeakObjectPtr<UInstancedStaticMeshComponent> Batch;
        TWeakObjectPtr<UMaterialInstanceDynamic> Finish;
        uint32 Bit=0;

        void Apply(const KoopSiteSeason::State& State) const
        {
            if (auto* Mesh=Batch.Get()) Mesh->SetHiddenInGame((State.Active&Bit)==0);
            if (Bit&(KoopSiteSeason::Trunks|KoopSiteSeason::Crowns))
                if (auto* Paint=Finish.Get())
                    Paint->SetVectorParameterValue(TEXT("WillowDye"),
                        FLinearColor(State.Colour[0],State.Colour[1],State.Colour[2]));
        }
    };
    TArray<FOwner> Attached;
    KoopSiteSeason::State Shown;

    void Bind(UInstancedStaticMeshComponent* Batch,UMaterialInstanceDynamic* Mat,uint32 Bit)
    {
        if (!Bit) return;
        Attached.RemoveAllSwap([](const FOwner& O){return !O.Batch.IsValid();});
        FOwner& Owner=Attached.AddDefaulted_GetRef();
        Owner.Batch=Batch;
        Owner.Finish=Mat;
        Owner.Bit=Bit;
        Owner.Apply(Shown);
    }
    void Apply(const KoopSiteSeason::State& State)
    {
        if (Shown.Active==State.Active && !std::memcmp(Shown.Colour,State.Colour,sizeof(State.Colour))) return;
        Shown=State;
        for (const FOwner& Owner:Attached) Owner.Apply(Shown);
    }
};
