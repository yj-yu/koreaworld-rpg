#pragma once

#include "CoreMinimal.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Misc/Base64.h"
#include "KoopSupporters.h"

// One component per seated pose, in source order. Complete a late
// join in short batches and reuse transforms when the crowd returns.
struct FKoopSupporterLayer
{
    using Plan=KoopMatch::FanPlan;
    TArray<TWeakObjectPtr<UInstancedStaticMeshComponent>> Groups;
    TArray<KoopMatch::StandRow> Rows;
    TArray<FTransform> Added;
    uint32 Active=0;
    bool bShowing=false;

    void Bind(UInstancedStaticMeshComponent* Batch,const FString& Layout)
    {
        Batch->ComponentTags.Add(TEXT("StadiumFans"));
        Batch->SetHiddenInGame(true);
        Batch->SetCastShadow(false);
        Batch->SetNumCustomDataFloats(3);
        Groups.Add(Batch);
        if (Groups.Num()!=1) return;
        TArray<uint8> Bytes;
        if (Layout.Len()>436908 || !FBase64::Decode(Layout,Bytes) ||
            !Plan::Check(Bytes.GetData(),Bytes.Num())) return;
        Rows.SetNumUninitialized(Bytes.Num()/sizeof(KoopMatch::StandRow));
        FMemory::Memcpy(Rows.GetData(),Bytes.GetData(),Bytes.Num());
    }

    void Draw(const KoopMatch::Supporters& Pose)
    {
        if (Groups.Num()!=int32(Plan::Casts)) return;
        const uint32 Target=Plan::Draw(Active,Pose.Count,Rows.Num());
        if (!Target && !bShowing) return;
        const FVector Anchor(Pose.Centre[0],Pose.Centre[1],Pose.Centre[2]);
        for (uint32 CastIndex=0;CastIndex<Plan::Casts;++CastIndex)
        {
            auto* Batch=Groups[CastIndex].Get();
            if (!Batch) continue;
            if (!Target)
            {
                Batch->SetHiddenInGame(true);
                continue;
            }
            if (!Batch->GetComponentLocation().Equals(Anchor,.001))
                Batch->SetWorldLocation(Anchor);
            if (Active!=Target) Extend(Batch,CastIndex,Target);
            if (!bShowing) Batch->SetHiddenInGame(false);
        }
        bShowing=Target!=0;
        if (Target) Active=Target;
    }

    void Extend(UInstancedStaticMeshComponent* Batch,uint32 CastIndex,uint32 Target)
    {
        const uint32 Last=Plan::Count(Target,CastIndex);
        uint32 First=uint32(Batch->GetInstanceCount());
        if (First>Last)
        {
            Batch->ClearInstances();
            First=0;
        }
        if (First==Last) return;
        if (!First) Batch->PreAllocateInstancesMemory(int32(Plan::Count(Rows.Num(),CastIndex)));
        const uint32 Start=First*Plan::Casts+CastIndex;
        Added.Reset(int32(Last-First));
        for (uint32 I=Start; I<Target; I+=Plan::Casts)
        {
            const auto& R=Rows[I];
            Added.Emplace(FRotator(0,R.Angle(),0),FVector(R.At[0],R.At[1],R.At[2]));
        }
        const auto Ids=Batch->AddInstancesById(Added,false,false);
        for (int32 I=0; I<Ids.Num(); ++I)
        {
            const auto& R=Rows[Start+uint32(I)*Plan::Casts];
            float Paint[]={R.Frame[0]/512.f,R.Frame[1]/512.f,1800.f/R.Frame[2]};
            Batch->SetCustomDataById(Ids[I],MakeArrayView(Paint));
        }
    }
};
