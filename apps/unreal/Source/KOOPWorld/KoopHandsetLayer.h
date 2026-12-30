#pragma once

#include "KoopHandset.h"
#include "GameFramework/Actor.h"
#include "HAL/FileManager.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"

namespace KoopCrowd
{
// A handoff can change the wearer each frame. Keep one component for
// each visible prop and update only the transform while it is in use.
struct FHandsets
{
    FProcMeshSection Shape;
    TArray<TWeakObjectPtr<UProceduralMeshComponent>> Live;
    int32 Used=0;
    bool Ready() const { return Shape.ProcVertexBuffer.Num()>0; }
    void Begin() { Used=0; }
    void End()
    {
        while (Live.Num()>Used)
        {
            auto Mesh=Live.Pop(EAllowShrinking::No);
            if (Mesh.IsValid()) Mesh->DestroyComponent();
        }
    }
    void Clear() { Begin(); End(); Shape=FProcMeshSection{}; }
    void Attach(const FString& Folder,uint32 Session,KoopSocial::PropKind Kind=KoopSocial::PropKind::Phone)
    {
        Clear();
        const FString File=FPaths::Combine(Folder,Kind==KoopSocial::PropKind::Skewer ? TEXT("Skewer.khp") :
            Kind==KoopSocial::PropKind::Flyer ? TEXT("Flyer.khp") : TEXT("Handset.khp"));
        const int64 Size=IFileManager::Get().FileSize(*File);
        TArray<uint8> Bytes;
        KoopSocial::Handset Source;
        if (Size<16 || Size>KoopSocial::Handset::Budget || !FFileHelper::LoadFileToArray(Bytes,*File) ||
            !Source.Open(Bytes.GetData(),Bytes.Num(),Session,Kind)) return;
        Shape.bEnableCollision=false;
        Shape.bSectionVisible=true;
        Shape.ProcVertexBuffer.Reserve(int32(Source.Points.size()));
        Shape.ProcIndexBuffer.Reserve(int32(Source.Indices.size()));
        for (const auto& V:Source.Points)
        {
            auto& Out=Shape.ProcVertexBuffer.AddDefaulted_GetRef();
            Out.Position=FVector(V.Point.X,V.Point.Y,V.Point.Z);
            Out.Normal=FVector(V.Normal.X,V.Normal.Y,V.Normal.Z).GetSafeNormal();
            if (Out.Normal.IsNearlyZero()) Out.Normal=FVector::UpVector;
            FVector X,Y;
            Out.Normal.FindBestAxisVectors(X,Y);
            Out.Tangent=FProcMeshTangent(X,false);
            Out.Color=FColor(V.R,V.G,V.B,V.Roughness);
            Shape.SectionLocalBox+=Out.Position;
        }
        for (const auto Index:Source.Indices) Shape.ProcIndexBuffer.Add(Index);
    }
    void Draw(AActor* Owner,const KoopSocial::HandsetPose& P,const FTransform& Root)
    {
        if (!Ready() || !P.Valid()) return;
        if (Used==Live.Num()) Live.AddDefaulted();
        auto& Mesh=Live[Used];
        if (!Mesh.IsValid())
        {
            auto* Mat=LoadObject<UMaterialInterface>(nullptr,
                TEXT("/Game/KOOP/Generated/V4/M_V4_portrait1_Both.M_V4_portrait1_Both"));
            if (!Mat) return;
            Mesh=NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Mesh.Get());
            Mesh->SetMobility(EComponentMobility::Movable);
            Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Mesh->SetGenerateOverlapEvents(false);
            Mesh->SetCanEverAffectNavigation(false);
            Mesh->SetMaterial(0,Mat);
            Mesh->SetProcMeshSection(0,Shape);
            Mesh->RegisterComponent();
        }
        const FQuat Q=FQuat(P.X,P.Y,P.Z,P.W).GetNormalized();
        Mesh->SetWorldTransform(FTransform(Q,FVector(P.Centre.X,P.Centre.Y,P.Centre.Z))*Root);
        ++Used;
    }
};
}
