#pragma once

#include "KoopFacewear.h"
#include "KoopCrowdLayer.h"

namespace KoopFacewear
{
static TAutoConsoleVariable<int32> Count(TEXT("r.KOOP.CrowdFacewear"),Capacity,
    TEXT("Middle-distance glasses and masks in one shared section. 0 off, up to 12 wearers."));

struct FLayer
{
    struct FItem
    {
        U32 Body=0,Row=0,Visible=0,Actor=0;
        float Score=0;
        Anchor Pose;
    };
    FItem Current[Capacity],Previous[Capacity];
    Shape Shapes[32];
    uint64 Paired[32]{};
    int32 Used=0,Last=0,Limit=0;
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    TArray<FVector> Positions,Normals;
    TArray<FProcMeshTangent> Tangents;
    TArray<FColor> Colours;
    TArray<int32> Indices;

    void Release()
    {
        Last=0;
        KoopMeshLifetime::Retire(Mesh);
        Positions.Empty(); Normals.Empty(); Tangents.Empty();
        Colours.Empty(); Indices.Empty();
    }
    void Reset()
    {
        Release();
        Used=Limit=0;
        for (auto& Rows:Paired) Rows=0;
        for (auto& Entry:Shapes) Entry=Shape{};
    }
    void Begin()
    {
        Used=0;
        Limit=FMath::Clamp(Count.GetValueOnGameThread(),0,Capacity);
    }
    void Consider(const KoopCrowd::FView& Crowd,const KoopCrowd::ViewPriority& Priority,const Position& Eye,
        U32 Body,U32 Row,const KoopLive::Actor& A,const KoopLayers::Gait& G,const KoopLayers::Walk& W,
        U32 Flags,const KoopPassers::Instance& Input)
    {
        const U32 Visible=Flags&Shapes[Body].Available;
        if (!Visible || !Limit || A.Pitch!=0 || A.Roll!=0 || A.Scale<.4f || A.Scale>2.f) return;
        const float X=A.At.X-Eye.X,Y=A.At.Y-Eye.Y,Z=A.At.Z-Eye.Z;
        const float D=X*X+Y*Y+Z*Z;
        if (D>=Range2) return;
        const float Score=Priority.Score(D,X,Y,Z,A.Scale,false,false);
        if (Score>=Range2 || (Used>=Limit && Score>=Current[Used-1].Score)) return;
        int32 At=Used<Limit ? Used++ : Limit-1;
        while (At && Score<Current[At-1].Score)
        {
            Current[At]=Current[At-1];
            --At;
        }
        auto& Item=Current[At];
        Item.Body=Body; Item.Row=Row; Item.Visible=Visible; Item.Actor=A.Id; Item.Score=Score;
        Item.Pose.Set(Crowd.WithFaces.Rigs[Body],Crowd.Clips,Body,Row,A,G,W,Input);
    }
    void Append(const Rig& R,const Piece& Part,const Anchor& At,bool Rebuild)
    {
        const int32 Offset=Positions.Num();
        const FVector Normal=-KoopFitting::Vec(At.Axes[0]).GetSafeNormal();
        const FProcMeshTangent Tangent(KoopFitting::Vec(At.Axes[1]).GetSafeNormal(),false);
        for (U32 I=0;I<Part.Count;++I)
        {
            const auto& V=R.Rest[Part.First+I];
            Positions.Add(KoopFitting::Vec(At.Place(V)));
            Normals.Add(Normal);
            Tangents.Add(Tangent);
            if (Rebuild)
                Colours.Add(FLinearColor(V.Colour[0],V.Colour[1],V.Colour[2],.48f).ToFColor(false));
        }
        if (Rebuild) for (U32 I=0;I<Part.Indices;++I)
            Indices.Add(Offset+int32(R.Triangles[Part.Start+I]-Part.First));
    }
    // Called after LiveBatches validates the actual KWM1 part. A custom
    // tier, mismatched rig or missing batch cannot leave floating frames.
    void Finish(AActor* Owner,const KoopCrowd::FView& Crowd)
    {
        int32 Active=0;
        for (int32 I=0;I<Used;++I)
        {
            const auto& Item=Current[I];
            if (Paired[Item.Body]&(uint64(1)<<Item.Row)) Current[Active++]=Item;
        }
        if (!Active)
        {
            if (Last) Release();
            return;
        }
        // Distance determines admission only. Keep the index buffer when
        // two walkers pass one another or the camera turns around them.
        std::sort(Current,Current+Active,[](const FItem& A,const FItem& B)
        {
            if (A.Body!=B.Body) return A.Body<B.Body;
            if (A.Visible!=B.Visible) return A.Visible<B.Visible;
            return A.Actor<B.Actor;
        });
        bool Rebuild=!Mesh.IsValid() || Active!=Last;
        bool Moved=false;
        for (int32 I=0;I<Active;++I)
        {
            const auto& A=Current[I];
            const auto& B=Previous[I];
            if (A.Body!=B.Body || A.Visible!=B.Visible) Rebuild=true;
            if (std::memcmp(&A.Pose,&B.Pose,sizeof(Anchor))!=0) Moved=true;
        }
        if (!Rebuild && !Moved) return;
        if (!Mesh.IsValid())
        {
            auto* Mat=KoopFitting::PlainMaterial();
            if (!Mat) return;
            Mesh=NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Mesh.Get());
            Mesh->SetMobility(EComponentMobility::Movable);
            Mesh->SetCastShadow(false);
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->SetGenerateOverlapEvents(false);
            Mesh->SetCanEverAffectNavigation(false);
            Mesh->SetMaterial(0,Mat);
            Mesh->RegisterComponent();
        }
        Positions.Reset(); Normals.Reset(); Tangents.Reset();
        if (Rebuild) { Colours.Reset(); Indices.Reset(); }
        for (int32 I=0;I<Active;++I)
        {
            const auto& A=Current[I];
            const auto& R=Crowd.WithFaces.Rigs[A.Body];
            const auto& Parts=Shapes[A.Body];
            if (A.Visible&KoopCrowd::Glasses) Append(R,Parts.Glass,A.Pose,Rebuild);
            if (A.Visible&KoopCrowd::FaceMask) Append(R,Parts.Mask,A.Pose,Rebuild);
            Previous[I]=A;
        }
        Last=Active;
        if (Rebuild)
            Mesh->CreateMeshSection(0,Positions,Indices,Normals,TArray<FVector2D>(),Colours,Tangents,false);
        else Mesh->UpdateMeshSection(0,Positions,Normals,TArray<FVector2D>(),TArray<FColor>(),Tangents);
    }
};
}
