#pragma once

#include "CoreMinimal.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "GameFramework/Actor.h"
#include "KoopLanternPlan.h"

namespace KoopLanterns
{
inline const UKoopLanternPlan* Plan(UStaticMesh* Mesh)
{
    return Mesh ? Cast<UKoopLanternPlan>(Mesh->GetAssetUserDataOfClass(UKoopLanternPlan::StaticClass())) : nullptr;
}

// Select the original complete mesh if an optional companion is absent.
inline bool Ready(UStaticMesh* Mesh)
{
    const auto* Data=Plan(Mesh);
    if (!Data || Data->Strings.IsEmpty() || Data->Strings.Num()>2) return false;
    int32 Count=0;
    for (const auto& String:Data->Strings)
    {
        if (!IsValid(String.Shell.Get()) || String.Local.IsEmpty() || String.Local.Num()>1024-Count) return false;
        Count+=String.Local.Num();
    }
    return true;
}

// Use the parent MID. No new clock, per-frame transform loop or per-lamp
// material. The parent owns the tile offset and the site pose is applied once.
template<class Sink>
void Place(AActor* Owner,UInstancedStaticMeshComponent* Parent,const TArray<FTransform>& Sites,bool bStage,Sink Save)
{
    if (!Parent || !Parent->ComponentHasTag(TEXT("PaperStrings"))) return;
    const auto* Data=Plan(Parent->GetStaticMesh());
    if (!Data) return;
    for (const auto& String:Data->Strings)
    {
        auto* Batch=NewObject<UInstancedStaticMeshComponent>(Owner);
        Owner->AddInstanceComponent(Batch);
        Batch->SetMobility(EComponentMobility::Movable);
        Batch->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Batch->SetCanEverAffectNavigation(false);
        Batch->SetCastShadow(false);
        Batch->SetStaticMesh(String.Shell.Get());
        Batch->SetMaterial(0,Parent->GetMaterial(0));
        Batch->ComponentTags.Add(TEXT("Variant"));
        Batch->SetWorldTransform(Parent->GetComponentTransform());
        if (bStage) Batch->SetVisibility(false);
        TArray<FTransform> Poses;
        Poses.Reserve(Sites.Num()*String.Local.Num());
        for (const auto& Site:Sites)
            for (const auto& Local:String.Local) Poses.Add(Local*Site);
        Batch->AddInstances(Poses,false,false,false);
        Batch->RegisterComponent();
        Save(Batch);
    }
}
}
