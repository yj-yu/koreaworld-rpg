#pragma once
#include "KoopMeadow.h"
#include "Async/Async.h"
#include "GameFramework/Actor.h"
#include "HAL/FileManager.h"
#include "HAL/PlatformTime.h"
#include "Materials/MaterialInterface.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"
#include <atomic>

namespace KoopMeadow
{
struct FPatch
{
    FProcMeshSection Section;
    double Ground=0.;
};
using FReady=TSharedPtr<FPatch,ESPMode::ThreadSafe>;
using FCancel=TSharedPtr<std::atomic<bool>,ESPMode::ThreadSafe>;

// Read, validate and expand on a worker. It owns no actor, component or
// renderer pointers. A discarded request cannot change a later camera.
inline FReady Decode(const FString& File,Header Info,const FCancel& Cancel)
{
    if (Cancel->load() || !Info.Valid() || IFileManager::Get().FileSize(*File)!=int64(Info.Bytes())) return {};
    TArray<uint8> Raw;
    View Source;
    if (!FFileHelper::LoadFileToArray(Raw,*File) ||
        !Source.Open(Info,Raw.GetData(),Raw.Num()) || Cancel->load()) return {};
    auto Patch=MakeShared<FPatch,ESPMode::ThreadSafe>();
    Patch->Ground=Source.At(0).At(0,0).Y;
    auto& Part=Patch->Section;
    Part.bSectionVisible=true;
    Part.bEnableCollision=false;
    const int32 Count=int32(Info.Count)*9;
    Part.ProcVertexBuffer.SetNum(Count);
    Part.ProcIndexBuffer.SetNumUninitialized(Count);
    for (uint32 I=0;I<Info.Count;++I)
    {
        if (!(I&127u) && Cancel->load()) return {};
        const Tuft Grass=Source.At(I);
        for (uint32 J=0;J<9;++J)
        {
            const Vertex V=Grass.At(J/3,J%3);
            const int32 K=int32(I*9+J);
            const double Tip=J%3==2 ? 1. : 0.;
            auto& Out=Part.ProcVertexBuffer[K];
            Out.Position=FVector(-V.Z*100.,V.X*100.,(V.Y-Patch->Ground)*100.);
            Out.Normal=FVector::UpVector;
            Out.Tangent=FProcMeshTangent(FVector::RightVector,false);
            Out.Color=FLinearColor(V.R,V.G,V.B,1.f).ToFColor(false);
            Out.UV0=FVector2D(Tip,1.);
            Out.UV1=FVector2D(1.,Tip);
            // The original camera shader moves the tips 9 mm east. Retain
            // world phase across metre and tile boundaries, even in Jeju.
            const double Phase=FMath::Fmod((Info.CX+V.X)*1.7+(Info.CZ+V.Z)*.85,6.283185307179586);
            Out.UV2=FVector2D(Phase,0.);
            Part.ProcIndexBuffer[K]=uint32(K);
            Part.SectionLocalBox+=Out.Position;
        }
    }
    // Include the shader's distance fade into the ground and tip wind.
    Part.SectionLocalBox.Min.Z-=14.;
    Part.SectionLocalBox.Min.Y-=1.;
    Part.SectionLocalBox.Max.Y+=1.;
    return Patch;
}

inline FVector Origin(const Header& Info,FIntPoint Centre,double Ground)
{
    return FVector((double(Centre.Y)*1000.-Info.CZ)*100.,(Info.CX-double(Centre.X)*1000.)*100.,Ground*100.);
}

struct FLayer
{
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    TFuture<FReady> Pending;
    FCancel Cancel;
    Header Waiting{},Shown{},Failed{};
    double Ground=0.,Retry=0.;

    void Clear()
    {
        if (Cancel) Cancel->store(true);
        Cancel.Reset();
        Pending=TFuture<FReady>();
        if (Mesh.IsValid()) Mesh->DestroyComponent();
        Mesh.Reset();
        Waiting=Shown=Failed=Header{};
        Ground=Retry=0.;
    }

    // Call every tick, including the interval between game packets. Suppress
    // the static lawn only when a replacement is actually in the scene.
    bool Draw(AActor* Owner,const FString& Folder,const Header& Info,FIntPoint Centre,
              FVector Eye,bool bOutside,UMaterialInterface* Material)
    {
        if (!Owner || !Material || !bOutside || !Info.Valid() || Folder.IsEmpty() ||
            FVector::DistSquared2D(Origin(Info,Centre,0.),Eye)>150.*150.)
        {
            if (Pending.IsValid() || Mesh.IsValid() || Shown.Epoch || Failed.Epoch) Clear();
            return false;
        }
        if (Pending.IsValid())
        {
            if (!Waiting.Same(Info)) Cancel->store(true);
            if (Pending.IsReady())
            {
                const auto Patch=Pending.Get();
                const bool bCurrent=Waiting.Same(Info) && !Cancel->load();
                Pending=TFuture<FReady>();
                Cancel.Reset();
                if (bCurrent && Patch)
                {
                    const bool bNew=!Mesh.IsValid();
                    if (bNew)
                    {
                        auto* Sheet=NewObject<UProceduralMeshComponent>(Owner);
                        Owner->AddInstanceComponent(Sheet);
                        Sheet->SetCastShadow(false);
                        Sheet->SetCollisionEnabled(ECollisionEnabled::NoCollision);
                        Sheet->SetGenerateOverlapEvents(false);
                        Sheet->SetCanEverAffectNavigation(false);
                        Sheet->SetMobility(EComponentMobility::Movable);
                        Sheet->SetVisibleInRayTracing(false);
                        Mesh=Sheet;
                    }
                    Shown=Info;
                    Ground=Patch->Ground;
                    Mesh->SetWorldLocation(Origin(Shown,Centre,Ground));
                    Mesh->SetMaterial(0,Material);
                    Mesh->SetProcMeshSection(0,Patch->Section);
                    if (bNew) Mesh->RegisterComponent();
                    Failed=Header{};
                }
                else if (bCurrent)
                {
                    Failed=Info;
                    Retry=FPlatformTime::Seconds()+.5;
                }
            }
        }
        if (!Pending.IsValid() && (!Mesh.IsValid() || !Shown.Same(Info)) &&
            (!Failed.Same(Info) || FPlatformTime::Seconds()>=Retry))
        {
            Waiting=Info;
            const FString Name=FPaths::Combine(Folder,FString::Printf(TEXT("Meadow_%u.kme"),Info.Epoch));
            Cancel=MakeShared<std::atomic<bool>,ESPMode::ThreadSafe>(false);
            Pending=Async(EAsyncExecution::ThreadPool,[Name,Info,Stop=Cancel](){return Decode(Name,Info,Stop);});
        }
        if (!Mesh.IsValid()) return false;
        const FVector Where=Origin(Shown,Centre,Ground);
        const bool bCurrent=Shown.Same(Info);
        // Retain a neighbouring metre only while a replacement is pending.
        // A failed or distant view must leave the tile fallback visible.
        const bool bShow=bCurrent || (Pending.IsValid() && FVector::DistSquared2D(Where,Eye)<=160.*160.);
        if (bShow)
        {
            Mesh->SetWorldLocation(Where);
            if (Mesh->GetMaterial(0)!=Material) Mesh->SetMaterial(0,Material);
        }
        Mesh->SetVisibility(bShow);
        return bShow && Mesh->IsRegistered();
    }
};
}
