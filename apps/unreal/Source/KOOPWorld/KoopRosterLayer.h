#pragma once

#include "KoopRoster.h"
#include "KoopMatchLayer.h"

// A field is live for a single match. Keep the immutable artist vertices
// on the GPU and update one table, including on a camera or tile change.
namespace KoopRoster
{
inline KoopScene::FReady Prepare(const FString& Path,U32 Slot,KoopScene::FFill Fill)
{
    const int64 Size=IFileManager::Get().FileSize(*Path);
    if (Slot>=CountLimit || Size<32 || Size>FileLimit) return nullptr;
    TArray<uint8> Raw;
    Uniform Model;
    if (!FFileHelper::LoadFileToArray(Raw,*Path) || Raw.Num()!=Size ||
        !Model.Open(Raw.GetData(),Raw.Num())) return nullptr;
    auto Output=MakeShared<KoopScene::FPrepared,ESPMode::ThreadSafe>();
    auto& Section=Output->Section;
    Section.bEnableCollision=false;
    Section.bSectionVisible=true;
    Section.ProcVertexBuffer.SetNum(Model.Shape.Vertices);
    Section.ProcIndexBuffer.SetNumUninitialized(Model.Shape.Indices);
    for (U32 I=0;I<Model.Shape.Vertices;++I) Fill(Section,int32(I),Model.At(I,Slot));
    for (U32 I=0;I<Model.Shape.Indices;++I) Section.ProcIndexBuffer[I]=Model.Shape.Index(I);
    // Keep culling local to the athlete even on a long throw. The pose
    // table has already had the root translation removed.
    Section.SectionLocalBox=FBox(FVector(-420.),FVector(420.));
    return Output;
}

struct FMember
{
    U32 Id=0;
    uint64 Used=0;
    FVector Place=FVector::ZeroVector;
    TWeakObjectPtr<UProceduralMeshComponent> Mesh;
    TFuture<KoopScene::FReady> Pending;
    bool bStarted=false;
    void Clear()
    {
        if (auto* Part=Mesh.Get()) Part->DestroyComponent();
        *this=FMember{};
    }
};

struct FView : KoopMatch::FPalette
{
    FMember Slots[CountLimit];
    TWeakObjectPtr<UMaterialInterface> Parent;
    TWeakObjectPtr<UMaterialInstanceDynamic> Dye;
    U32 Field=0;
    uint64 Step=0;
    bool bFresh=false,bSettle=false;

    UMaterialInterface* Material()
    {
        if (!Parent.IsValid())
        {
            const FString Name=TEXT("M_V4_match_Both")+KoopSurfaces::RosterKey();
            const FString Path=TEXT("/Game/KOOP/Generated/V4/")+Name+TEXT(".")+Name;
            Parent=LoadObject<UMaterialInterface>(nullptr,*Path,nullptr,LOAD_NoWarn);
        }
        return Parent.Get();
    }

    void Clear()
    {
        if (!Field) return;
        for (auto& Member:Slots) Member.Clear();
        Field=0;
        Palette.Reset();
        Texture.Reset();
        Dye.Reset();
        Step=0;
        bDirty=bFresh=bSettle=false;
    }

    void Submit(const KoopMatch::View& Game,const View& Frame)
    {
        if (Field!=Game.Info.Mesh || !Game.Rows) Clear();
        if (!Field)
        {
            if (!Frame.Count) return;
            Field=Game.Info.Mesh;
            Palette.SetNum(CountLimit*Bones);
        }
        ++Step;
        // Preserve slots when distance sorting changes. Allocate only
        // after reserving every returning body, including a late join.
        U32 Map[CountLimit]{};
        for (U32 I=0; I<Frame.Count; ++I)
        {
            const U32 Id=Frame.At(I).Id;
            U32 Slot=0;
            while (Slot<CountLimit && Slots[Slot].Id!=Id) ++Slot;
            Map[I]=Slot;
            if (Slot<CountLimit) Slots[Slot].Used=Step;
        }
        const auto* Centre=Game.Info.Centre;
        for (U32 I=0; I<Frame.Count; ++I)
        {
            auto Slot=Map[I];
            const auto Actor=Frame.At(I);
            if (Slot==CountLimit)
            {
                Slot=0;
                for (U32 J=1; J<CountLimit; ++J) if (Slots[J].Used<Slots[Slot].Used) Slot=J;
                Slots[Slot].Clear();
                Slots[Slot].Id=Actor.Id;
                Slots[Slot].Used=Step;
            }
            auto& Member=Slots[Slot];
            const auto Root=Actor.At(0);
            const FVector At(Centre[0]+Root.A[0][3],Centre[1]+Root.A[1][3],Centre[2]+Root.A[2][3]);
            const auto* Part=Member.Mesh.Get();
            const bool bCut=!Part || !Part->IsVisible() || FVector::DistSquared(Member.Place,At)>900.*900.;
            Member.Place=At;
            for (U32 J=0; J<Bones; ++J)
            {
                auto Local=Actor.At(J);
                for (int D=0; D<3; ++D) Local.A[D][3]-=Root.A[D][3];
                bDirty|=Palette[Bones*Slot+J].Advance(Local,bCut);
            }
        }
        bFresh=true;
        bSettle=bDirty;
    }

    UMaterialInstanceDynamic* Paint(AActor* Owner)
    {
        if (auto* Existing=Dye.Get()) return Existing;
        auto* Base=Material();
        if (!Base) return nullptr;
        auto* Map=CreatePalette();
        if (!Map) return nullptr;
        auto* Skin=UMaterialInstanceDynamic::Create(Base,Owner);
        if (!Skin) return nullptr;
        Skin->SetTextureParameterValue(TEXT("SportsJoints"),Map);
        Dye=Skin;
        return Skin;
    }

    void Pump(AActor* Owner,const FString& Folder,KoopScene::FFill Fill)
    {
        if (!Field) return;
        if (!bFresh && bSettle)
        {
            for (auto& Pair:Palette) bDirty|=Pair.Advance(Pair.Current,true);
            bSettle=false;
        }
        bFresh=false;
        int32 Loading=0,Installed=0;
        for (const auto& Member:Slots) if (Member.Pending.IsValid()) ++Loading;
        for (U32 I=0; I<CountLimit; ++I)
        {
            auto& Member=Slots[I];
            if (!Member.Id) continue;
            auto* Part=Member.Mesh.Get();
            const bool bVisible=Member.Used==Step;
            if (!bVisible)
            {
                if (Part && Part->IsVisible()) Part->SetVisibility(false);
                // Do not starve visible teammates when an async read
                // finishes after its owner has gone out of shot.
                if (Member.Pending.IsValid() && Member.Pending.IsReady()) Member.Clear();
                continue;
            }
            if (!Member.bStarted && Loading<3)
            {
                const auto Path=FPaths::Combine(Folder,FString::Printf(TEXT("Roster_%u.kam"),Member.Id));
                Member.bStarted=true;
                ++Loading;
                Member.Pending=Async(EAsyncExecution::ThreadPool,
                    [Path,I,Fill](){return Prepare(Path,I,Fill);});
            }
            if (Member.Pending.IsValid() && Member.Pending.IsReady() && Installed<2)
            {
                auto Ready=Member.Pending.Get();
                Member.Pending=TFuture<KoopScene::FReady>();
                if (!Ready) continue;
                auto* Surface=Paint(Owner);
                if (!Surface) continue;
                Part=NewObject<UProceduralMeshComponent>(Owner);
                Owner->AddInstanceComponent(Part);
                Part->SetMobility(EComponentMobility::Movable);
                Part->SetCollisionEnabled(ECollisionEnabled::NoCollision);
                Part->SetCanEverAffectNavigation(false);
                Part->SetCastShadow(false);
                Part->SetMaterial(0,Surface);
                Part->SetProcMeshSection(0,Ready->Section);
                Member.Mesh=Part;
                ++Installed;
            }
            if (!Part) continue;
            if (!Part->GetComponentLocation().Equals(Member.Place,.001)) Part->SetWorldLocation(Member.Place);
            if (!Part->IsVisible()) Part->SetVisibility(true);
            if (!Part->IsRegistered()) Part->RegisterComponent();
        }
        if (bDirty) Upload();
    }
};
}
