#pragma once

#include "CoreMinimal.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "KoopSeats.h"
#include "KoopSeatPlan.h"

// One reusable close batch alongside the Nanite terraces. The source's
// simple pans and backs stay in the terrace when a shell leaves the view.
struct FKoopSeatLayer
{
    TWeakObjectPtr<UInstancedStaticMeshComponent> Chairs;
    FTransform Site;
    KoopSeats::Stand Window;

    bool Open(UStaticMesh* Mesh,const FString& Digest)
    {
        const auto* Plan=Cast<UKoopSeatPlan>(Mesh->GetAssetUserDataOfClass(UKoopSeatPlan::StaticClass()));
        return Plan && Plan->Digest==Digest && Window.Open(Plan->Bytes.GetData(),Plan->Bytes.Num());
    }

    void Bind(UInstancedStaticMeshComponent* Batch)
    {
        Chairs=Batch;
        Batch->SetNumCustomDataFloats(4);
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
        if (!Window.Visible() && Eye.SizeSquared()>200.*200.) return;
        const int32 Previous=Batch->GetInstanceCount();
        Window.Visit({float(Eye.X),float(Eye.Y),float(Eye.Z)},[&](uint32 I,const KoopSeats::Seat& Seat)
        {
            const auto& P=Seat.Location;
            const FTransform Pose=FTransform(FRotator(0,Seat.Yaw,0),FVector(P.X,P.Y,P.Z)*100.)*Site;
            const int32 Index=int32(I);
            if (Index<Previous) Batch->UpdateInstanceTransform(Index,Pose,false,false,true);
            else Added.Add(Pose);
            Changes.Emplace(Index,FLinearColor(Seat.Red,Seat.Green,Seat.Blue,float(Seat.Label)));
        });
        const int32 Target=int32(Window.Visible());
        if (!Target && Previous) Batch->ClearInstances();
        else if (Target<Previous)
        {
            for (int32 I=Previous-1;I>=Target;--I) Removed.Add(I);
            Batch->RemoveInstances(Removed,true);
            Removed.Reset();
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
        }
        Batch->MarkRenderStateDirty();
        Changes.Reset();
    }

private:
    TArray<FTransform> Added;
    TArray<int32> Removed;
    TArray<TPair<int32,FLinearColor>> Changes;
};
