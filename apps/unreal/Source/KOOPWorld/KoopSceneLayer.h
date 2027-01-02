#pragma once
#include "KoopScene.h"
#include "KoopMatch.h"
#include "KoopSurfaces.h"
#include "Async/Async.h"
#include "Engine/Texture2D.h"
#include "HAL/FileManager.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"

// A scene describes a visible set, so dropping a packet cannot lose a door
// event. Retain components at stable slots. Only transforms change on a run.
// All file reads, validation and mesh buffer preparation happen off thread.
namespace KoopScene
{
static_assert(UE_ARRAY_COUNT(KoopSurfaces::SceneStyles)==StyleCount);
struct FPrepared
{
    FProcMeshSection Section;
    TArray<uint8> Pixels;
    uint32 Width=0,Height=0;
};
using FReady=TSharedPtr<FPrepared,ESPMode::ThreadSafe>;
using FFill=void (*)(FProcMeshSection&,int32,const KoopGeometry::Vertex&);
inline FReady Read(const FString& Path,bool bPanel,FFill Fill,uint32 RigJoints=0)
{
    const auto Size=IFileManager::Get().FileSize(*Path);
    if (Size<16 || Size>MaxFile) return nullptr;
    TArray<uint8> Raw;
    if (!FFileHelper::LoadFileToArray(Raw,*Path) || Raw.Num()!=Size) return nullptr;
    auto Output=MakeShared<FPrepared,ESPMode::ThreadSafe>();
    if (bPanel)
    {
        Sign Face;
        if (!Face.Open(Raw.GetData(),Raw.Num())) return nullptr;
        Output->Width=Face.Width;
        Output->Height=Face.Height;
        Output->Pixels.Append(Face.Pixels,Raw.Num()-16);
    }
    else
    {
        KoopGeometry::View View;
        if (!Shape(View,Raw.GetData(),Raw.Num())) return nullptr;
        if (RigJoints && (RigJoints>KoopMatch::MaxJoints || View.Vertices>96000)) return nullptr;
        auto& Section=Output->Section;
        Section.bEnableCollision=false;
        Section.bSectionVisible=true;
        Section.ProcVertexBuffer.SetNum(View.Vertices);
        Section.ProcIndexBuffer.SetNumUninitialized(View.Indices);
        for (U32 I=0;I<View.Vertices;++I)
        {
            const auto V=View.At(I);
            if (RigJoints && !KoopMatch::Vertex(V,RigJoints)) return nullptr;
            Fill(Section,int32(I),V);
        }
        for (U32 I=0;I<View.Indices;++I) Section.ProcIndexBuffer[I]=View.Index(I);
    }
    return Output;
}

struct FResource
{
    TFuture<FReady> Pending;
    FReady Ready;
    TWeakObjectPtr<UTexture2D> Map;
    uint32 Seen=0;
    bool bStarted=false,bImage=false;

    UTexture2D* Texture()
    {
        if (Map.IsValid()) return Map.Get();
        if (!Ready || !Ready->Width || !Ready->Height) return nullptr;
        auto* Image=UTexture2D::CreateTransient(Ready->Width,Ready->Height,PF_R8G8B8A8);
        if (!Image || !Image->GetPlatformData() || Image->GetPlatformData()->Mips.Num()!=1) return nullptr;
        auto& Bulk=Image->GetPlatformData()->Mips[0].BulkData;
        if (Bulk.GetBulkDataSize()!=Ready->Pixels.Num()) return nullptr;
        void* Data=Bulk.Lock(LOCK_READ_WRITE);
        if (Data) FMemory::Memcpy(Data,Ready->Pixels.GetData(),Ready->Pixels.Num());
        Bulk.Unlock();
        if (!Data) return nullptr;
        Image->SRGB=true;
        Image->NeverStream=true;
        Image->AddressX=TA_Clamp;
        Image->AddressY=TA_Clamp;
        Image->Filter=TF_Bilinear;
        Image->UpdateResource();
        Map=Image;
        return Image;
    }
};
struct FDraw
{
    TWeakObjectPtr<UProceduralMeshComponent> Component;
    TWeakObjectPtr<UMaterialInstanceDynamic> Material;
    uint32 Mesh=0,Image=0,Style=0,Seen=0;
    float Power=0;
    FTransform Previous=FTransform::Identity;
    void Remove()
    {
        if (Component.IsValid()) Component->DestroyComponent();
        *this=FDraw{};
    }
};
struct FView
{
    TMap<uint32,FResource> Data;
    TMap<uint32,FDraw> Live;
    TArray<Pose> Items;
    TWeakObjectPtr<UMaterialInterface> Materials[StyleCount];
    uint32 Revision=0;
    void Clear()
    {
        for (auto& Pair:Live) Pair.Value.Remove();
        Live.Empty();
        Data.Empty();
        Items.Reset();
    }
    UMaterialInterface* Material(uint32 Kind)
    {
        auto& Base=Materials[Kind];
        if (!Base.IsValid())
        {
            const FString Name=FString(TEXT("M_V4_"))+KoopSurfaces::SceneStyles[Kind]+
                TEXT("_Front")+KoopSurfaces::Suffix();
            const FString Path=TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name;
            Base=LoadObject<UMaterialInterface>(nullptr,*Path,nullptr,LOAD_NoWarn);
        }
        return Base.Get();
    }
    bool Available()
    {
        for (uint32 I=0;I<StyleCount;++I) if (!Material(I)) return false;
        return true;
    }
    bool Visible(const Pose& Row) const
    {
        const auto* Draw=Live.Find(Row.Slot);
        return Draw && Draw->Style==Row.Style && Draw->Mesh==Row.Mesh &&
            Draw->Component.IsValid() && Draw->Component->IsRegistered();
    }
    void Submit(const Scene& Snapshot)
    {
        if (!Snapshot.Items)
        {
            if (!Live.IsEmpty() || !Data.IsEmpty() || !Items.IsEmpty()) Clear();
            return;
        }
        ++Revision;
        Items.SetNumUninitialized(Snapshot.Count);
        for (uint32 I=0;I<Snapshot.Count;++I)
        {
            const Pose Row=Snapshot.At(I);
            Items[I]=Row;
            Data.FindOrAdd(Row.Mesh).Seen=Revision;
            if (Row.Image) Data.FindOrAdd(Row.Image).Seen=Revision;
            if (auto* Draw=Live.Find(Row.Slot)) Draw->Seen=Revision;
        }
        for (auto It=Live.CreateIterator();It;++It) if (It.Value().Seen!=Revision)
        {
            It.Value().Remove();
            It.RemoveCurrent();
        }
        for (auto It=Data.CreateIterator();It;++It)
            if (It.Value().Seen!=Revision && !It.Value().Pending.IsValid()) It.RemoveCurrent();
    }
    void Pump(AActor* Owner,const FString& Folder,FFill Fill)
    {
        if (Items.IsEmpty() && Data.IsEmpty()) return;
        int32 InFlight=0;
        int64 Resources=0;
        constexpr int64 Budget=384ll*1024*1024;
        for (auto It=Data.CreateIterator();It;++It)
        {
            auto& Source=It.Value();
            if (Source.Pending.IsValid())
            {
                if (!Source.Pending.IsReady()) {++InFlight;continue;}
                Source.Ready=Source.Pending.Get();
                Source.Pending=TFuture<FReady>();
            }
            if (Source.Seen!=Revision) { It.RemoveCurrent();continue; }
            if (Source.Ready)
            {
                const auto& S=*Source.Ready;
                Resources+=S.Section.ProcVertexBuffer.GetAllocatedSize()+
                    S.Section.ProcIndexBuffer.GetAllocatedSize()+S.Pixels.GetAllocatedSize();
                if (Resources>Budget) break;
            }
        }
        if (Resources>Budget) { Clear(); return; }
        auto Prepare=[&](uint32 Id,bool bImage)->FResource*
        {
            auto& Source=Data.FindChecked(Id);
            if (!Source.bStarted && InFlight<6)
            {
                Source.bStarted=true;
                Source.bImage=bImage;
                const FString Path=FPaths::Combine(Folder,FString::Printf(TEXT("Scene_%u.ksb"),Id));
                Source.Pending=Async(EAsyncExecution::ThreadPool,
                    [Path,bImage,Fill]() { return Read(Path,bImage,Fill); });
                ++InFlight;
            }
            return Source.Ready && Source.bImage==bImage?&Source:nullptr;
        };
        const double Deadline=FPlatformTime::Seconds()+.002;
        int64 DrawBytes=0;
        bool Uploaded=false;
        for (const Pose& Row:Items)
        {
            auto* Mesh=Prepare(Row.Mesh,false);
            auto* Image=Row.Image?Prepare(Row.Image,true):nullptr;
            if (!Mesh) continue;
            const auto& Section=Mesh->Ready->Section;
            DrawBytes+=Section.ProcVertexBuffer.GetAllocatedSize()+Section.ProcIndexBuffer.GetAllocatedSize();
            if (DrawBytes>Budget) break;
            auto& Draw=Live.FindOrAdd(Row.Slot);
            Draw.Seen=Revision;
            const FTransform PoseNow(FQuat(Row.X,Row.Y,Row.Z,Row.W).GetNormalized(),
                FVector(Row.At.X,Row.At.Y,Row.At.Z),FVector(Row.Scale.X,Row.Scale.Y,Row.Scale.Z));
            const bool Changed=Draw.Mesh!=Row.Mesh || Draw.Style!=Row.Style || !Draw.Component.IsValid();
            if (!Changed && !Draw.Previous.Equals(PoseNow,1.e-7))
            {
                Draw.Component->SetWorldTransform(PoseNow,false,nullptr,ETeleportType::TeleportPhysics);
                Draw.Previous=PoseNow;
            }
            if (Row.Image && !Image) continue;
            if (!Changed && Draw.Image==Row.Image && Draw.Power==Row.Gain) continue;
            if (Uploaded && FPlatformTime::Seconds()>=Deadline) continue;
            auto* Base=Material(Row.Style);
            if (!Base) continue;
            auto* Texture=Image?Image->Texture():nullptr;
            if (Image && !Texture) continue;
            if (Changed)
            {
                // Keep the old draw until the budget admits its replacement.
                Draw.Remove();
                auto* Part=NewObject<UProceduralMeshComponent>(Owner);
                Owner->AddInstanceComponent(Part);
                Part->SetMobility(EComponentMobility::Movable);
                Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
                Part->SetCanEverAffectNavigation(false);
                Part->SetCastShadow(Row.Style==Solid);
                Part->SetProcMeshSection(0,Section);
                Part->SetWorldTransform(PoseNow,false,nullptr,ETeleportType::TeleportPhysics);
                Draw.Previous=PoseNow;
                Draw.Component=Part;
                Draw.Mesh=Row.Mesh;
                Draw.Style=Row.Style;
                Draw.Seen=Revision;
            }
            if (Image || Row.Style==Lamp)
            {
                if (!Draw.Material.IsValid()) Draw.Material=UMaterialInstanceDynamic::Create(Base,Owner);
                if (!Draw.Material.IsValid()) { Draw.Remove();continue; }
                if (Texture) Draw.Material->SetTextureParameterValue(TEXT("StationSign"),Texture);
                else Draw.Material->SetScalarParameterValue(TEXT("LampPower"),Row.Gain);
                Base=Draw.Material.Get();
            }
            Draw.Component->SetMaterial(0,Base);
            if (!Draw.Component->IsRegistered()) Draw.Component->RegisterComponent();
            Draw.Image=Row.Image;
            Draw.Power=Row.Gain;
            Uploaded=true;
        }
        if (DrawBytes>Budget) Clear();
    }
};
}
