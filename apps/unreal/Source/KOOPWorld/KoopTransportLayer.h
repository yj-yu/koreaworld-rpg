#pragma once

#include "KoopTransport.h"
#include "Async/Async.h"
#include "HAL/FileManager.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Misc/SecureHash.h"
#include "ProceduralMeshComponent.h"

// Session data only. Never execute content or instantiate arbitrary
// assets requested by a frame. Read checked geometry on the worker pool.
namespace KoopTransport
{
struct FShape
{
    TArray<uint8> Bytes;
    KoopGeometry::View Mesh;
    FString Key;
};
using FReadyShape=TSharedPtr<FShape,ESPMode::ThreadSafe>;
struct FSource
{
    TFuture<FReadyShape> Pending;
    FReadyShape Ready;
    bool bTried=false;
    U32 Seen=0;
};
struct FBody
{
    TWeakObjectPtr<UProceduralMeshComponent> Part;
    U32 Shape=0,Seen=0;
    Continuity History;
    Position Tint{};
    void Clear()
    {
        if (Part.IsValid()) Part->DestroyComponent();
        Part.Reset();
    }
};
struct FView
{
    TMap<U32,FSource> Shapes;
    TMap<U32,FBody> Bodies;
    U32 Revision=0;
    void Clear()
    {
        for (auto& Pair:Bodies) Pair.Value.Clear();
        Bodies.Empty();
        Shapes.Empty();
    }
    static FReadyShape Read(const FString& File)
    {
        const int64 Length=IFileManager::Get().FileSize(*File);
        if (Length<16 || Length>ShapeLimit) return {};
        auto Source=MakeShared<FShape,ESPMode::ThreadSafe>();
        if (!FFileHelper::LoadFileToArray(Source->Bytes,*File) ||
            Source->Bytes.Num()!=Length || !OpenShape(Source->Mesh,Source->Bytes.GetData(),Length)) return {};
        // Match the catalogue by content. This is a routing key only.
        // The pack builder verifies SHA-256 and authoring bounds.
        uint8 Digest[20];
        FSHA1::HashBuffer(Source->Bytes.GetData(),Source->Bytes.Num(),Digest);
        Source->Key=BytesToHex(Digest,20).ToLower();
        return Source;
    }
    template <typename ChooseMaterial,typename FillVertex,typename ChooseArt>
    void Update(AActor* Owner,const FString& Folder,const Batch& Items,UMaterialInterface* Material,
        ChooseMaterial Choose,FillVertex Fill,ChooseArt Replace)
    {
        if (!Items.Count) { if (!Bodies.IsEmpty() || !Shapes.IsEmpty()) Clear(); return; }
        ++Revision;
        uint32 Pending=0,Used=0,Uploaded=0;
        for (auto& Pair:Shapes)
        {
            auto& Asset=Pair.Value;
            if (!Asset.Pending.IsValid()) continue;
            if (!Asset.Pending.IsReady()) { ++Pending; continue; }
            Asset.Ready=Asset.Pending.Get();
            Asset.Pending=TFuture<FReadyShape>();
        }
        // Input is sorted by distance. Both queued work and committed
        // geometry are bounded independently of the number of instances.
        for (U32 I=0;I<Items.Count;++I)
        {
            const Item R=Items.At(I);
            auto& Asset=Shapes.FindOrAdd(R.Shape);
            Asset.Seen=Revision;
            if (!Asset.bTried && Pending<6)
            {
                const FString File=FPaths::Combine(Folder,FString::Printf(TEXT("Transport_%u.kwm"),R.Shape));
                Asset.bTried=true;
                Asset.Pending=Async(EAsyncExecution::ThreadPool,[File]() { return FView::Read(File); });
                ++Pending;
            }
            auto& Body=Bodies.FindOrAdd(R.Slot);
            auto* Prior=Shapes.Find(Body.History.Waiting);
            const bool bFailed=Asset.bTried && !Asset.Pending.IsValid() && !Asset.Ready;
            const U32 Current=Body.History.Select(R,Asset.Ready.IsValid(),bFailed,Prior && Prior->Ready.IsValid());
            if (bFailed) continue;
            const auto Source=Current==R.Shape ? Asset.Ready : Current && Prior ? Prior->Ready : FReadyShape();
            const FQuat Rotation=FQuat(R.X,R.Y,R.Z,R.W).GetNormalized();
            const FTransform Pose(Rotation,FVector(R.At.X,R.At.Y,R.At.Z),FVector(R.Size.X,R.Size.Y,R.Size.Z));
            if (Source && Replace(Source->Key,Pose,Items.Colour(I))) continue;
            const bool bChanged=!Body.Part.IsValid() || Body.Shape!=Current ||
                Body.Tint.X!=R.Tint.X || Body.Tint.Y!=R.Tint.Y || Body.Tint.Z!=R.Tint.Z;
            const uint32 Cost=Source ? uint32(Source->Bytes.Num()) : 0;
            if (!Source || (bChanged && Uploaded+Cost>8u*1024*1024))
            {
                // Track even an empty slot so a rapidly changing first
                // panel can use the previous request on the next update.
                if (Body.Part.IsValid())
                {
                    if (!Body.History.Retain(bFailed,Used)) continue;
                    Body.Part->SetWorldTransform(Pose,false,nullptr,ETeleportType::TeleportPhysics);
                }
                Body.Seen=Revision;
                continue;
            }
            if (Used+Cost>96u*1024*1024) continue;
            Used+=Cost;
            if (bChanged)
            {
                Uploaded+=Cost;
                const auto& Mesh=Source->Mesh;
                FProcMeshSection Section;
                Section.bEnableCollision=false;
                Section.bSectionVisible=true;
                Section.ProcVertexBuffer.SetNum(Mesh.Vertices);
                Section.ProcIndexBuffer.SetNumUninitialized(Mesh.Indices);
                for (U32 J=0;J<Mesh.Vertices;++J)
                {
                    auto V=Mesh.At(J);
                    V.Colour[0]*=R.Tint.X;
                    V.Colour[1]*=R.Tint.Y;
                    V.Colour[2]*=R.Tint.Z;
                    Fill(Section,int32(J),V);
                }
                for (U32 J=0;J<Mesh.Indices;++J) Section.ProcIndexBuffer[J]=Mesh.Index(J);
                if (!Body.Part.IsValid())
                {
                    auto* Part=NewObject<UProceduralMeshComponent>(Owner);
                    Owner->AddInstanceComponent(Part);
                    Part->SetMobility(EComponentMobility::Movable);
                    Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
                    Part->SetCanEverAffectNavigation(false);
                    Body.Part=Part;
                }
                Body.Part->SetProcMeshSection(0,Section);
                Body.Shape=Current;
                Body.Tint=R.Tint;
            }
            Body.History.Bytes=Cost;
            auto* Surface=Choose(Items.Colour(I),R.Kind);
            if (!Surface) Surface=Material;
            if (Body.Part->GetMaterial(0)!=Surface) Body.Part->SetMaterial(0,Surface);
            Body.Seen=Revision;
            Body.Part->SetWorldTransform(Pose,false,nullptr,ETeleportType::TeleportPhysics);
            if (!Body.Part->IsRegistered()) Body.Part->RegisterComponent();
        }
        for (auto It=Bodies.CreateIterator();It;++It) if (It.Value().Seen!=Revision)
        {
            It.Value().Clear();
            It.RemoveCurrent();
        }
        for (auto It=Shapes.CreateIterator();It;++It)
            if (It.Value().Seen!=Revision && !It.Value().Pending.IsValid()) It.RemoveCurrent();
    }
};
}
