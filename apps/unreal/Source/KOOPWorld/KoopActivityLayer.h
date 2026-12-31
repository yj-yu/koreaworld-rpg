#pragma once
#include "KoopActivity.h"
#include "Async/Async.h"
#include "GameFramework/Actor.h"
#include "HAL/FileManager.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"

// Keep one in-flight build and one dynamic section for the whole vicinity.
// The worker never retains packet pointers, actors, components or materials.
namespace KoopActivity
{
struct FResidentMesh
{
    TArray<uint8> Bytes;
    Shape Mesh;
};
using FSource=TSharedPtr<FResidentMesh,ESPMode::ThreadSafe>;
using FTable=TMap<uint32,FSource>;
struct FResult
{
    uint64 Revision=0;
    FTable Shapes;
    TArray<FVector> Points,Normals;
    TArray<FColor> Colours;
    TArray<FProcMeshTangent> Tangents;
    TArray<int32> Triangles;
};
using FReady=TSharedPtr<FResult,ESPMode::ThreadSafe>;
struct FView
{
    TWeakObjectPtr<UProceduralMeshComponent> Part;
    TFuture<FReady> Pending;
    FTable Shapes;
    TArray<U32> Layout;
    TArray<uint8> Latest;
    TArray<uint8> Submitted;
    uint64 SubmittedRevision=0;
    bool bRemember=false;
    FIntPoint Origin=FIntPoint::ZeroValue;
    uint64 Revision=0;
    bool bBuilt=false;

    static FSource Load(const FString& Folder,U32 Id)
    {
        const auto File=FPaths::Combine(Folder,FString::Printf(TEXT("Activity_%u.kam"),Id));
        const int64 Size=IFileManager::Get().FileSize(*File);
        if (Size<32 || Size>ShapeLimit) return {};
        auto Asset=MakeShared<FResidentMesh,ESPMode::ThreadSafe>();
        if (!FFileHelper::LoadFileToArray(Asset->Bytes,*File) || Asset->Bytes.Num()!=Size ||
            !Asset->Mesh.Open(Asset->Bytes.GetData(),Asset->Bytes.Num())) return {};
        return Asset;
    }

    static FReady Build(const FString& Folder,const TArray<uint8>& Packet,const FTable& Known,
                        uint64 Generation,bool bTopology)
    {
        Batch Active;
        if (!Active.Open(Packet.GetData(),Packet.Num())) return {};
        auto Data=MakeShared<FResult,ESPMode::ThreadSafe>();
        Data->Revision=Generation;
        U32 N=0,M=0;
        int64 Bytes=0;
        for (U32 I=0;I<Active.Count;++I)
        {
            const auto& G=Active.Groups[I];
            auto& Ref=Data->Shapes.FindOrAdd(G.Id);
            if (!Ref)
            {
                Ref=Known.FindRef(G.Id);
                if (!Ref) Ref=Load(Folder,G.Id);
                if (!Ref) return {};
                Bytes+=Ref->Bytes.Num();
                if (Bytes>64*1024*1024) return {};
            }
            if (!Ref->Mesh.Reserve(G,N,M)) return {};
        }
        Data->Points.SetNumUninitialized(N);
        Data->Normals.SetNumUninitialized(N);
        Data->Colours.SetNumUninitialized(N);
        Data->Tangents.SetNum(N);
        if (bTopology) Data->Triangles.Reserve(M);
        U32 First=0;
        for (U32 I=0;I<Active.Count;++I)
        {
            const auto& G=Active.Groups[I];
            const auto& Mesh=Data->Shapes.FindChecked(G.Id)->Mesh;
            const auto AddVertex=[&](U32 Local,const Vertex& V)
            {
                const int32 K=int32(First+Local);
                Data->Points[K]=FVector(V.P[0],V.P[1],V.P[2]);
                const FVector Normal(V.N[0],V.N[1],V.N[2]);
                Data->Normals[K]=Normal;
                Data->Colours[K]=FLinearColor(V.Colour[0],V.Colour[1],V.Colour[2],1).ToFColor(false);
                FVector Tx,Ty;
                Normal.FindBestAxisVectors(Tx,Ty);
                Data->Tangents[K]=FProcMeshTangent(Tx,false);
            };
            const auto AddFace=[&](U32 X,U32 Y,U32 Z)
            {
                if (!bTopology) return;
                Data->Triangles.Add(int32(First+X));
                Data->Triangles.Add(int32(First+Y));
                Data->Triangles.Add(int32(First+Z));
            };
            if (!Mesh.Draw(G,AddVertex,AddFace)) return {};
            First+=Mesh.DrawVertices()*G.Count;
        }
        return Data;
    }

    void Clear()
    {
        if (!Layout.IsEmpty()) ++Revision;
        Layout.Reset();
        Latest.Reset();
        Submitted.Reset();
        Shapes.Reset();
        if (Part.IsValid()) Part->DestroyComponent();
        Part.Reset();
        bBuilt=false;
    }

    void Submit(const FString& Folder,const Batch& Actors,FIntPoint Cell)
    {
        if (!Actors.Count) { Clear(); return; }
        // Match the packet actually sent to the worker, never a queued pose.
        // A failed build and a new world origin always require a retry.
        if ((Pending.IsValid() || (bBuilt && Part.IsValid())) &&
            Cell==Origin && SubmittedRevision==Revision && !Submitted.IsEmpty() &&
            Submitted.Num()==int32(Actors.Length) &&
            !FMemory::Memcmp(Submitted.GetData(),Actors.Source,Actors.Length))
        {
            Latest.Reset();
            return;
        }
        bRemember=Actors.Count<=4 && Actors.Length<=30*1024;
        TArray<U32> Next;
        Next.Reserve(2*Actors.Count);
        for (U32 I=0;I<Actors.Count;++I)
        {
            Next.Add(Actors.Groups[I].Id);
            Next.Add(Actors.Groups[I].Count);
            if (Actors.Groups[I].Bones || Actors.Groups[I].Targets) bRemember=false;
        }
        if (Layout!=Next || Cell!=Origin)
        {
            ++Revision;
            Origin=Cell;
            Layout=MoveTemp(Next);
            bBuilt=false;
            if (Part.IsValid()) Part->SetVisibility(false);
        }
        Latest.Reset(Actors.Length);
        Latest.Append(Actors.Source,int32(Actors.Length));
        Dispatch(Folder);
    }

    void Dispatch(const FString& Folder)
    {
        if (Pending.IsValid() || Latest.IsEmpty()) return;
        if (bRemember)
        {
            Submitted=Latest;
            SubmittedRevision=Revision;
        }
        else Submitted.Reset();
        Pending=Async(EAsyncExecution::ThreadPool,
            [Folder,Packet=MoveTemp(Latest),Known=Shapes,Generation=Revision,Topology=!bBuilt]()
            {
                return FView::Build(Folder,Packet,Known,Generation,Topology);
            });
    }

    void Pump(AActor* Owner,UMaterialInterface* Surface)
    {
        if (!Pending.IsValid() || !Pending.IsReady()) return;
        const auto Data=Pending.Get();
        Pending=TFuture<FReady>();
        if (!Data)
        {
            if (Part.IsValid()) Part->SetVisibility(false);
            bBuilt=false;
            return;
        }
        if (Data->Revision!=Revision || Layout.IsEmpty()) return;
        if (!Part.IsValid())
        {
            if (Data->Triangles.IsEmpty()) { bBuilt=false;return; }
            auto* Component=NewObject<UProceduralMeshComponent>(Owner);
            Owner->AddInstanceComponent(Component);
            Component->SetMobility(EComponentMobility::Movable);
            Component->SetCollisionEnabled(ECollisionEnabled::NoCollision);
            Component->SetCanEverAffectNavigation(false);
            Component->SetMaterial(0,Surface);
            Component->RegisterComponent();
            Part=Component;
        }
        if (!Data->Triangles.IsEmpty())
            Part->CreateMeshSection(0,Data->Points,Data->Triangles,Data->Normals,TArray<FVector2D>(),
                Data->Colours,Data->Tangents,false);
        else
            Part->UpdateMeshSection(0,Data->Points,Data->Normals,TArray<FVector2D>(),Data->Colours,Data->Tangents);
        bBuilt=true;
        Part->SetVisibility(true);
        Shapes=MoveTemp(Data->Shapes);
    }
};
}
