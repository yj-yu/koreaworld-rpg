#pragma once

#include "KoopGameMode.h"
#include "KoopTreeWind.h"
#include "Camera/PlayerCameraManager.h"
#include "Components/InstancedStaticMeshComponent.h"

// One instance per tree, even where two rings meet. Retain the original
// placements and swap each trunk and its leaves together. The state is
// owned by the tile, so origin rebases never affect the layout or a save.
struct FKoopForest
{
    FKoopModelLevels Levels;
    FIntPoint WindTile=FIntPoint::ZeroValue;
    TArray<FTransform3f> Poses;
    FBox Bounds=FBox(ForceInit);
    FVector Previous=FVector::ZeroVector,Snapshot=FVector::ZeroVector;
    double Focal=0.,TargetFocal=0.,MaxHeight=0.;
    int32 Cursor=0;
    bool bUpdating=false;

    // AddInstance already schedules the upload. Set both channels before
    // that upload, never in a per-frame walk through all the trees.
    void BendData(UInstancedStaticMeshComponent* Mesh,int32 Index,const FTransform& Pose) const
    {
        if (Mesh->NumCustomDataFloats!=2) return;
        const FVector P=Pose.GetLocation();
        const float Data[]={float(Pose.GetScale3D().X*100.),KoopTreeWind::Phase(WindTile.X,WindTile.Y,P.X,P.Y)};
        Mesh->SetCustomData(Index,MakeArrayView(Data),false);
    }

    static double Lens(APlayerController* Viewer)
    {
        int32 Width=0,Height=0;
        Viewer->GetViewportSize(Width,Height);
        const auto* Camera=Viewer->PlayerCameraManager.Get();
        const double Angle=Camera ? Camera->GetFOVAngle() : 90.;
        if (Width<=0 || Angle<=2. || Angle>=177.) return 800.;
        return FMath::Clamp(.5*Width/FMath::Tan(FMath::DegreesToRadians(.5*Angle)),200.,6000.);
    }
    static uint8 Tier(const FTransform3f& Pose,const FVector& Eye,double Pixels,uint8 Old)
    {
        const double Height=100.*Pose.GetScale3D().Z;
        FVector Centre(Pose.GetLocation());
        Centre.Z+=.5*Height;
        return KoopDetail::Tree(FVector::DistSquared(Eye,Centre),Height,Pixels,Old);
    }
    void Populate(const TArray<FTransform>& Input,FVector Eye,double Pixels)
    {
        const int32 N=Input.Num();
        Poses.Reserve(N);
        Previous=Eye;
        Focal=Pixels;
        Levels.Entries.SetNum(N);
        for (auto& Indices:Levels.Owner) Indices.SetNumUninitialized(N);
        for (int32 I=0;I<N;++I)
        {
            const FTransform& Placement=Input[I];
            auto& Current=Poses.Emplace_GetRef(Placement);
            Bounds+=Placement.GetLocation();
            MaxHeight=FMath::Max(MaxHeight,100.*Placement.GetScale3D().Z);
            KoopDetail::Reassign(I,Tier(Current,Eye,Focal,0),Levels.Entries,Levels.Owner,Levels.Count);
        }
        for (int32 K=0;K<3;++K)
        {
            TArray<FTransform> Batch;
            Batch.Reserve(Levels.Count[K]);
            for (int32 I=0;I<Levels.Count[K];++I) Batch.Add(Input[Levels.Owner[K][I]]);
            for (auto& Mesh:Levels.Batches[K])
            {
                Mesh->SetRemoveSwap();
                if (Batch.Num()) Mesh->AddInstances(Batch,false,false,false);
                if (K==2) for (int32 I=0;I<Batch.Num();++I) BendData(Mesh.Get(),I,Batch[I]);
            }
        }
    }
    // Budget both scans and changes. Crossing a dense wood in a fast
    // vehicle must never re-register an entire 3 km survey all at once.
    void Update(FVector Eye,double Pixels,int32& Tests,int32& Changes)
    {
        if (!bUpdating)
        {
            if (FVector::DistSquared(Eye,Previous)<300.*300. && FMath::Abs(Focal-Pixels)<Focal*.04) return;
            if (!Levels.Count[1] && !Levels.Count[2] && Bounds.ComputeSquaredDistanceToPoint(Eye)>
                FMath::Square(MaxHeight*(Pixels/36.+1.))) return;
            Snapshot=Eye;
            TargetFocal=Pixels;
            bUpdating=true;
        }
        for (;Cursor<Poses.Num();++Cursor)
        {
            if (!Tests || !Changes) return;
            --Tests;
            const uint8 Old=Levels.Entries[Cursor].Tier;
            const uint8 Next=Tier(Poses[Cursor],Snapshot,TargetFocal,Old);
            if (Old==Next) continue;
            --Changes;
            const auto Edit=KoopDetail::Reassign(Cursor,Next,Levels.Entries,Levels.Owner,Levels.Count);
            for (auto& Part:Levels.Batches[Old])
                if (Part.IsValid()) ensure(Part->RemoveInstance(Edit.Removed));
            const FTransform Pose(Poses[Cursor]);
            for (auto& Part:Levels.Batches[Next])
                if (Part.IsValid())
                {
                    const int32 Added=Part->AddInstance(Pose,false);
                    ensure(Added==Edit.Added);
                    if (Next==2 && Added>=0) BendData(Part.Get(),Added,Pose);
                }
        }
        Cursor=0;
        Previous=Snapshot;
        Focal=TargetFocal;
        bUpdating=false;
    }
};
