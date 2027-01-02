#pragma once

#include "CoreMinimal.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "GameFramework/Actor.h"
#include "Misc/Paths.h"
#include "KoopEaveAsset.h"
#include "KoopEavePlan.h"

struct FKoopEaveLayer
{
    TWeakObjectPtr<UInstancedStaticMeshComponent> Caps;
    FTransform Site;
    KoopEaves::Window Window;
    TArray<FTransform> Added;
    TArray<int32> Removed;

    void Bind(AActor* Owner,UInstancedStaticMeshComponent* Parent,const FString& Package,
              const FVector& Offset,bool bStage)
    {
        if (Package.IsEmpty() || Caps.IsValid()) return;
        const FString Object=Package+TEXT(".")+FPaths::GetCleanFilename(Package);
        // Live tiles prefetch the optional asset. Never block a drive to
        // load missing trim, including when an authored tier fell back.
        const auto* Plan=bStage ? FindObject<UKoopEavePlan>(nullptr,*Object)
            : LoadObject<UKoopEavePlan>(nullptr,*Object,nullptr,LOAD_NoWarn);
        if (!Plan || Plan->HasAnyFlags(RF_NeedLoad|RF_NeedPostLoad|RF_NeedPostLoadSubobjects) ||
            !Plan->Cap || !Window.Open(Plan->Rows.GetData(),Plan->Rows.Num())) return;
        auto* Batch=NewObject<UInstancedStaticMeshComponent>(Owner);
        Owner->AddInstanceComponent(Batch);
        Batch->SetMobility(EComponentMobility::Movable);
        Batch->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Batch->SetCanEverAffectNavigation(false);
        // The eave itself already casts the roof outline. Tiny moving
        // contact casters would invalidate shadow pages on every slot swap.
        Batch->SetCastShadow(false);
        Batch->SetStaticMesh(Plan->Cap.Get());
        Batch->SetMaterial(0,Parent->GetMaterial(0));
        Batch->ComponentTags.Add(TEXT("Variant"));
        Batch->SetWorldLocation(Offset);
        if (bStage) Batch->SetVisibility(false);
        Batch->RegisterComponent();
        Caps=Batch;
    }

    void Draw(const FVector& Camera)
    {
        auto* Batch=Caps.Get();
        if (!Batch) return;
        const FVector Eye=Site.InverseTransformPosition(Batch->GetComponentTransform().InverseTransformPosition(Camera));
        const int32 Old=Batch->GetInstanceCount();
        bool bMoved=false;
        Window.Visit({float(Eye.X),float(Eye.Y),float(Eye.Z)},
            [&](uint32 I,const KoopEaves::Row& Row,KoopEaves::Point P)
        {
            const FVector Normal(-Row.Step.Y,Row.Step.X,0);
            const FTransform Local(Normal.Rotation(),FVector(P.X,P.Y,P.Z),FVector(Row.Width,Row.Width,Row.Height));
            const FTransform Pose=Local*Site;
            if (int32(I)>=Old) Added.Add(Pose);
            else
            {
                Batch->UpdateInstanceTransform(int32(I),Pose,false,false,true);
                bMoved=true;
            }
        });
        const int32 Count=int32(Window.Visible());
        if (Count<Old)
        {
            if (!Count) Batch->ClearInstances();
            else
            {
                for (int32 I=Old-1;I>=Count;--I) Removed.Add(I);
                Batch->RemoveInstances(Removed,true);
                Removed.Reset();
            }
        }
        else if (!Added.IsEmpty())
        {
            Batch->AddInstances(Added,false,false,false);
            Added.Reset();
        }
        else if (bMoved) Batch->MarkRenderStateDirty();
    }
};
