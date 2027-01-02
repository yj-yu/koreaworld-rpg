#pragma once

#include "KoopTurf.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/StaticMesh.h"
#include "GameFramework/Actor.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/Base64.h"
#include "Misc/Compression.h"

namespace KoopTurf
{
using FField=TSharedPtr<Field,ESPMode::ThreadSafe>;

inline bool Read(const FJsonObject& Layout,FField& Out)
{
    Out.Reset();
    const bool bGrass=Layout.HasField(TEXT("turf")),bLawn=Layout.HasField(TEXT("parkLawn"));
    if (!bGrass && !bLawn) return true;
    const auto Decode=[&](const TCHAR* Name,uint8* Destination,int32 Size,int32 MaxText)
    {
        FString Text;
        TArray<uint8> Binary;
        return Layout.TryGetStringField(Name,Text) && Text.Len()>=12 && Text.Len()<=MaxText &&
            Text.Len()%4==0 && FBase64::Decode(Text,Binary) && Binary.Num()>=8 && Binary.Num()<=Size+256 &&
            FCompression::UncompressMemory(NAME_Zlib,Destination,Size,Binary.GetData(),Binary.Num());
    };
    auto Result=MakeShared<Field,ESPMode::ThreadSafe>();
    if (bGrass && !Decode(TEXT("turf"),Result->Mask.data(),Bytes,22000)) return false;
    if (bLawn)
    {
        Result->Park.resize(ParkBytes);
        if (!Decode(TEXT("parkLawn"),Result->Park.data(),ParkBytes,167008)) return false;
    }
    Out=MoveTemp(Result);
    return true;
}

// Keep the source's two short-range models. The middle band has its
// own distance falloff and never toggles a fallback lawn or camera mesh.
struct FLayer
{
    struct FBatch
    {
        TWeakObjectPtr<UInstancedStaticMeshComponent> Mesh;
        TArray<FTransform> Rows;
        TArray<float> Parameters;
        void Clear()
        {
            if (Mesh.IsValid()) Mesh->DestroyComponent();
            Mesh.Reset();
            Rows.Empty();
            Parameters.Empty();
        }
        void Add(const Plant& P,double OffsetX,double OffsetZ)
        {
            const FVector Up=FVector(P.SlopeZ,-P.SlopeX,1.).GetSafeNormal();
            const FQuat Align=FQuat::FindBetweenNormals(FVector::UpVector,Up);
            Rows.Emplace(Align*FQuat(FVector::UpVector,P.Angle),
                FVector(-(OffsetZ+P.Z)*100.,(OffsetX+P.X)*100.,P.Y*100.),
                FVector(P.Span,P.Span,P.Tall));
            Parameters.Add(P.Limit);
            Parameters.Add(P.Phase);
            Parameters.Add(P.Tall);
            Parameters.Add(float(P.Kind));
        }
        void Show(AActor* Owner,UStaticMesh* Source,UMaterialInstanceDynamic* Finish)
        {
            if (Rows.IsEmpty()) { Clear();return; }
            auto* Batch=Mesh.Get();
            const bool bNew=!Batch;
            if (bNew)
            {
                Batch=NewObject<UInstancedStaticMeshComponent>(Owner);
                Owner->AddInstanceComponent(Batch);
                Batch->SetMobility(EComponentMobility::Movable);
                Batch->SetCollisionEnabled(ECollisionEnabled::NoCollision);
                Batch->SetCanEverAffectNavigation(false);
                Batch->SetGenerateOverlapEvents(false);
                Batch->SetCastShadow(false);
                Batch->SetVisibleInRayTracing(false);
                Batch->SetStaticMesh(Source);
                Batch->SetMaterial(0,Finish);
                Batch->SetEvaluateWorldPositionOffset(true);
                Batch->SetNumCustomDataFloats(4);
                Batch->SetCullDistances(5200,5400);
                Mesh=Batch;
            }
            if (Batch->GetInstanceCount()==Rows.Num())
                Batch->BatchUpdateInstancesTransforms(0,Rows,false,false,true);
            else
            {
                Batch->ClearInstances();
                Batch->AddInstances(Rows,false,false,false);
            }
            Batch->SetCustomData(0,Rows.Num()-1,MakeConstArrayView(Parameters),true);
            if (bNew) Batch->RegisterComponent();
        }
    } Batches[2];
    TWeakObjectPtr<UMaterialInstanceDynamic> Shared;
    TWeakObjectPtr<UMaterialInterface> Parent;
    TWeakPtr<Field,ESPMode::ThreadSafe> Sources[4];
    FIntPoint Origin=FIntPoint::ZeroValue,Focus=FIntPoint::ZeroValue;
    bool Active=false;
    int SourcesUsed=0;
    float Wetness=-1.f,Frost=-1.f;

    void Clear()
    {
        for (auto& B:Batches) B.Clear();
        for (auto& Source:Sources) Source.Reset();
        Shared.Reset();Parent.Reset();
        SourcesUsed=0;Active=false;
        Wetness=Frost=-1.f;
    }

    template<class TRegions,class TResolve>
    void Draw(AActor* Owner,const TRegions& Loaded,FIntPoint Centre,const FVector& Eye,
        bool bShow,float Wet,float Snow,UMaterialInterface* Material,TResolve&& Resolve)
    {
        if (!Owner || !Material || !bShow || Snow>.08f || Eye.ContainsNaN() || !std::isfinite(Wet+Snow))
        {
            if (Active) Clear();
            return;
        }
        const double E=Centre.X*1000.+Eye.Y*.01,S=Centre.Y*1000.-Eye.X*.01;
        const FIntPoint Snap(FMath::RoundToInt(E/Step)*Step,FMath::RoundToInt(S/Step)*Step);
        const int X0=FMath::FloorToInt((Snap.X-Range)*.001),X1=FMath::FloorToInt((Snap.X+Range)*.001);
        const int Z0=FMath::FloorToInt((Snap.Y-Range)*.001),Z1=FMath::FloorToInt((Snap.Y+Range)*.001);
        FField Fields[4];
        FIntPoint Keys[4];
        int Count=0;
        bool bDirty=!Active || Origin!=Centre || Focus!=Snap || Parent.Get()!=Material;
        for (int X=X0;X<=X1;++X) for (int Z=Z0;Z<=Z1;++Z)
        {
            const FIntPoint Key(X,Z);
            const auto* Region=Loaded.Find(Key);
            if (!Region || !Region->Turf || !Region->Turf->Ready) continue;
            const double A=E-X*1000.,B=S-Z*1000.;
            if (A>=0. && A<1000. && B>=0. && B<1000. && Eye.Z*.01-Region->Turf->Sample(A,B).Y>8.)
            {
                if (Active) Clear();
                return;
            }
            if (Sources[Count].Pin()!=Region->Turf) bDirty=true;
            Fields[Count]=Region->Turf;Keys[Count++]=Key;
        }
        if (!Count)
        {
            if (Active) Clear();
            return;
        }
        if (bDirty || SourcesUsed!=Count)
        {
            if (Parent.Get()!=Material) Clear();
            for (auto& B:Batches) { B.Rows.Reset();B.Parameters.Reset(); }
            for (int I=0;I<Count;++I)
            {
                const FIntPoint Key=Keys[I];
                Fields[I]->Visit(Key.X,Key.Y,Snap.X-Key.X*1000,Snap.Y-Key.Y*1000,[&](const Plant& P)
                {
                    Batches[P.Long?1:0].Add(P,(Key.X-Centre.X)*1000.,(Key.Y-Centre.Y)*1000.);
                });
            }
            if (!Batches[0].Rows.IsEmpty() || !Batches[1].Rows.IsEmpty())
            {
                const auto Model=[&](int Slot,const TCHAR* Id)->UStaticMesh*
                {
                    auto* Batch=Batches[Slot].Mesh.Get();
                    if (Batch) return Batch->GetStaticMesh();
                    return Batches[Slot].Rows.IsEmpty()?nullptr:Resolve(Id);
                };
                auto* Short=Model(0,TEXT("nature/lawn"));
                auto* Long=Model(1,TEXT("nature/hill-grass"));
                if (!Shared.IsValid()) Shared=UMaterialInstanceDynamic::Create(Material,Owner);
                if (!Shared.IsValid() || (!Short && !Batches[0].Rows.IsEmpty()) ||
                    (!Long && !Batches[1].Rows.IsEmpty())) { Clear();return; }
                Batches[0].Show(Owner,Short,Shared.Get());
                Batches[1].Show(Owner,Long,Shared.Get());
            }
            else
            {
                for (auto& B:Batches) B.Clear();
                Shared.Reset();Wetness=Frost=-1.f;
            }
            for (int I=0;I<4;++I) Sources[I]=Fields[I];
            Active=true;Parent=Material;SourcesUsed=Count;Focus=Snap;Origin=Centre;
        }
        if (Shared.IsValid() && (Wetness!=Wet || Frost!=Snow))
        {
            Wetness=Wet;Frost=Snow;
            Shared->SetScalarParameterValue(TEXT("Wetness"),Wet);
            Shared->SetScalarParameterValue(TEXT("SnowCover"),Snow);
        }
    }
};
}
