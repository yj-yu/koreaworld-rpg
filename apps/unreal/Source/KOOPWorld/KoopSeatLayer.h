#pragma once

#include "CoreMinimal.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "KoopSeats.h"
#include "KoopSeatPlan.h"
#include "KoopPitchLights.h"
#include "KoopSupporterLayer.h"

// One reusable batch alongside the Nanite terraces. A bowl with separate
// far and middle moulds uses the GPU to select one LOD for each chair.
struct FKoopSeatLayer
{
    TWeakObjectPtr<UInstancedStaticMeshComponent> Chairs;
    FKoopPitchLights Pitch;
    FKoopSupporterLayer Fans;
    FTransform Site;
    KoopSeats::Stand Window;

    bool Open(UStaticMesh* Mesh,const FString& Digest)
    {
        const auto* Plan=Cast<UKoopSeatPlan>(Mesh->GetAssetUserDataOfClass(UKoopSeatPlan::StaticClass()));
        return Plan && Plan->Digest==Digest && Window.Open(Plan->Bytes.GetData(),Plan->Bytes.Num()) &&
            (!Window.HasLods() || Mesh->GetNumLODs()>=3);
    }

    void Bind(UInstancedStaticMeshComponent* Batch)
    {
        Chairs=Batch;
        Batch->SetNumCustomDataFloats(5);
        if (Window.HasLods())
        {
            Batch->SetCullDistances(0,int32(KoopSeats::Leave*100));
            return;
        }
        Batch->SetCullDistances(0,2000);
        // The fixed terrace already casts the pan and back shadows.
        Batch->SetCastShadow(false);
    }

    void Draw(const FVector& Camera)
    {
        auto* Batch=Chairs.Get();
        if (!Batch) return;
        // Region rebases move the component, never the local seat grid.
        const FVector Eye=Site.InverseTransformPosition(
            Batch->GetComponentTransform().InverseTransformPosition(Camera))*.01;
        const bool bLods=Window.HasLods();
        if (!Window.Visible() && Eye.SizeSquared()>FMath::Square(bLods ? KoopSeats::Enter : 200.f)) return;
        const int32 Previous=Batch->GetInstanceCount();
        Window.Visit({float(Eye.X),float(Eye.Y),float(Eye.Z)},[&](uint32 I,const KoopSeats::Seat& Seat)
        {
            const auto& P=Seat.Location;
            const FTransform Pose=FTransform(FRotator(0,Seat.Yaw,0),FVector(P.X,P.Y,P.Z)*100.,
                                            FVector(1.,Seat.Width,1.))*Site;
            const int32 Index=int32(I);
            if (Index<Previous) Batch->UpdateInstanceTransform(Index,Pose,false,false,true);
            else Added.Add(Pose);
            if (bLods)
            {
                Paints.Add(Seat.Red);
                Paints.Add(Seat.Green);
                Paints.Add(Seat.Blue);
                Paints.Add(float(Seat.Label));
                Paints.Add(Seat.Width);
            }
            else Changes.Emplace(Index,FLinearColor(Seat.Red,Seat.Green,Seat.Blue,float(Seat.Label)));
        });
        const int32 Target=int32(Window.Visible());
        if (!Target && Previous) Batch->ClearInstances();
        else if (Target<Previous)
        {
            for (int32 I=Previous-1;I>=Target;--I) Removed.Add(I);
            Batch->RemoveInstances(Removed,true);
            Removed.Reset();
        }
        if (bLods)
        {
            if (Added.IsEmpty()) return;
            // ID updates retain each prior slice. Never rebuild the
            // rendering proxy per chair or mark the entire stand dirty.
            if (!Previous) Batch->PreAllocateInstancesMemory(int32(Window.Count()));
            const auto Ids=Batch->AddInstancesById(Added,false,false);
            for (int32 I=0;I<Ids.Num();++I)
                Batch->SetCustomDataById(Ids[I],MakeArrayView(Paints.GetData()+5*I,5));
            Added.Reset();
            Paints.Reset();
            return;
        }
        if (!Added.IsEmpty())
        {
            Batch->AddInstances(Added,false,false,false);
            Added.Reset();
        }
        if (Changes.IsEmpty()) return;
        for (const auto& Paint:Changes)
        {
            Batch->SetCustomDataValue(Paint.Key,0,Paint.Value.R,false);
            Batch->SetCustomDataValue(Paint.Key,1,Paint.Value.G,false);
            Batch->SetCustomDataValue(Paint.Key,2,Paint.Value.B,false);
            Batch->SetCustomDataValue(Paint.Key,3,Paint.Value.A,false);
            Batch->SetCustomDataValue(Paint.Key,4,1.f,false);
        }
        Batch->MarkRenderStateDirty();
        Changes.Reset();
    }

private:
    TArray<FTransform> Added;
    TArray<float> Paints;
    TArray<int32> Removed;
    TArray<TPair<int32,FLinearColor>> Changes;
};
